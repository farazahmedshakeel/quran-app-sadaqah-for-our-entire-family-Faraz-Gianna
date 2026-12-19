"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Ornament } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, PageHeader, ProgressBar, ReviewBadge, SectionHead, Skeleton } from "@/components/ui";
import { QUIZZES } from "@/content/quizzes";
import { useAppStore, useHydrated } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { Quiz } from "@/lib/types";
import { cn, pct } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

type Mode = "home" | "quiz" | "result";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function QuizzesPage() {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const { celebrate } = useReward();
  const attempts = useAppStore((state) => state.quizzes.attempts);
  const recordQuizAttempt = useAppStore((state) => state.recordQuizAttempt);

  const [mode, setMode] = useState<Mode>("home");
  const [quizId, setQuizId] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);

  const quiz: Quiz | undefined = QUIZZES.find((item) => item.id === quizId);

  useEffect(() => {
    if (mode !== "home") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [mode, current]);

  const attemptStats = useMemo(() => {
    const map = new Map<string, { count: number; best: number }>();
    for (const attempt of attempts) {
      const existing = map.get(attempt.quizId) || { count: 0, best: 0 };
      map.set(attempt.quizId, { count: existing.count + 1, best: Math.max(existing.best, attempt.score) });
    }
    return map;
  }, [attempts]);

  const totalQuestions = QUIZZES.reduce((sum, item) => sum + item.questions.length, 0);

  const startQuiz = (id: string) => {
    const found = QUIZZES.find((item) => item.id === id);
    if (!found) return;
    setQuizId(id);
    setCurrent(0);
    setAnswers(Array(found.questions.length).fill(null));
    setMode("quiz");
  };

  const choose = (optionIndex: number) => {
    if (!quiz || answers[current] !== null) return;
    setAnswers((previous) => previous.map((value, index) => (index === current ? optionIndex : value)));
  };

  const next = () => {
    if (!quiz) return;
    if (current < quiz.questions.length - 1) {
      setCurrent((value) => value + 1);
      return;
    }
    const score = quiz.questions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
    if (hydrated) recordQuizAttempt({ quizId: quiz.id, score, total: quiz.questions.length, at: new Date().toISOString() });
    celebrate("quiz", { score, total: quiz.questions.length });
    setMode("result");
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading quizzes">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="learn-grid">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} style={{ height: 220, borderRadius: 20 }} />)}</div>
      </div>
    );
  }

  if (mode === "quiz" && quiz) {
    const question = quiz.questions[current];
    const selected = answers[current];
    const answered = selected !== null;
    const isCorrect = selected === question.answer;
    const progress = ((current + (answered ? 1 : 0)) / quiz.questions.length) * 100;
    return (
      <div className="auth-wrap" style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <Button variant="ghost" size="sm" icon="arrowLeft" onClick={() => { if (window.confirm("Leave this quiz? Your answers so far will not be saved.")) setMode("home"); }}>Leave quiz</Button>
          <Badge tone="gold" icon="quiz">Question {current + 1} of {quiz.questions.length}</Badge>
        </div>

        <Card>
          <div className="row-wrap" style={{ marginBottom: 12 }}>
            <Badge tone="green">{quiz.category}</Badge>
            <Badge icon="clock">{quiz.minutes} min</Badge>
            <span className="tiny muted" style={{ marginLeft: "auto" }}>{Math.round(progress)}% complete</span>
          </div>
          <ProgressBar value={progress} label="Quiz progress" />
          <h2 style={{ margin: "18px 0 14px", fontSize: "clamp(1.35rem, 2.4vw, 1.75rem)" }}>{question.prompt}</h2>

          <div className="stack-sm" role="group" aria-label="Answer options">
            {question.options.map((option, index) => {
              const chosen = selected === index;
              const correct = question.answer === index;
              const showCorrect = answered && correct;
              const showWrong = answered && chosen && !correct;
              return (
                <button
                  key={option}
                  type="button"
                  className={cn("quiz-option", chosen && !answered && "selected", showCorrect && "correct", showWrong && "wrong")}
                  onClick={() => choose(index)}
                  disabled={answered}
                  aria-pressed={chosen}
                >
                  <span className="quiz-letter" style={showCorrect ? { color: "var(--ok)" } : showWrong ? { color: "var(--err)" } : undefined}>{showCorrect ? <Icon name="check" size={14} /> : showWrong ? <Icon name="close" size={14} /> : LETTERS[index]}</span>
                  <span className="grow">{option}</span>
                </button>
              );
            })}
          </div>

          {answered ? (
            <div className={cn("notice", isCorrect ? "" : "rose")} style={{ marginTop: 16, alignItems: "flex-start" }} role="status">
              <Icon name={isCorrect ? "checkCircle" : "info"} style={{ color: isCorrect ? "var(--brand-2)" : "var(--rose)" }} />
              <span>
                <strong style={{ display: "block", marginBottom: 3 }}>{isCorrect ? "Correct. Well done." : "Not quite. The correct answer is highlighted above."}</strong>
                {question.explanation}
                {question.reference ? <span className="tiny muted" style={{ display: "block", marginTop: 5 }}><Ornament size={14} style={{ verticalAlign: "middle", marginRight: 4, color: "var(--gold-strong)" }} />{question.reference}</span> : null}
              </span>
            </div>
          ) : null}

          <div className="row-between" style={{ marginTop: 18 }}>            <span className="tiny muted">{answered ? "Read the explanation, then continue." : "Choose the answer you believe is correct."}</span>
            <Button variant="primary" iconRight="arrowRight" disabled={!answered} onClick={next}>{current === quiz.questions.length - 1 ? "See results" : "Next question"}</Button>
          </div>
        </Card>
        <p className="tiny muted" style={{ textAlign: "center", marginTop: 14 }}><ReviewBadge status={quiz.reviewStatus} /></p>
      </div>
    );
  }

  if (mode === "result" && quiz) {
    const score = quiz.questions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
    const percentage = pct(score, quiz.questions.length);
    const message = percentage >= 86 ? "Excellent. You have a strong grasp of this topic." : percentage >= 57 ? "Good work. Review the notes below and try again to reach full marks." : "Keep learning. Read each explanation and the lesson links, then try again.";
    return (
      <div className="auth-wrap" style={{ maxWidth: 820, margin: "0 auto" }}>
        <Card style={{ textAlign: "center", marginBottom: 18 }}>
          <div className="auth-mark"><div className="ring-wrap" style={{ justifyContent: "center" }}><div style={{ fontFamily: "var(--font-display)", fontSize: "3rem", color: percentage >= 57 ? "var(--brand-2)" : "var(--gold-strong)", lineHeight: 1 }}>{percentage}%</div></div></div>
          <h2>{quiz.title}</h2>
          <p className="small muted" style={{ marginTop: 6 }}>You answered {score} of {quiz.questions.length} questions correctly. {message}</p>
          <div className="row-wrap" style={{ justifyContent: "center", marginTop: 16 }}>
            <Button variant="primary" icon="refresh" onClick={() => startQuiz(quiz.id)}>Try again</Button>
            <Button variant="secondary" icon="quiz" onClick={() => setMode("home")}>All quizzes</Button>
            <Button variant="ghost" icon="lamp" onClick={() => { window.location.href = "/learn/"; }}>Learn more</Button>
          </div>
        </Card>

        <SectionHead title="Review your answers" description="Every question with the correct answer and the reason." />
        <div className="stack">
          {quiz.questions.map((question, index) => {
            const chosen = answers[index];
            const correct = chosen === question.answer;
            return (
              <Card key={question.prompt}>
                <div className="row-wrap" style={{ marginBottom: 8 }}>
                  <Badge tone={correct ? "green" : "rose"} icon={correct ? "checkCircle" : "close"}>{correct ? "Correct" : "Review"}</Badge>
                  <span className="tiny muted">Question {index + 1}</span>
                </div>
                <p style={{ fontWeight: 680, marginBottom: 10 }}>{question.prompt}</p>
                <div className="stack-sm">
                  {question.options.map((option, optionIndex) => (
                    <div key={option} className={cn("quiz-option", optionIndex === question.answer && "correct", optionIndex === chosen && optionIndex !== question.answer && "wrong")} style={{ cursor: "default", padding: "9px 12px", fontSize: "0.85rem" }}>
                      <span className="quiz-letter">{LETTERS[optionIndex]}</span>
                      <span className="grow">{option}{optionIndex === chosen ? <span className="tiny muted"> · Your answer</span> : null}{optionIndex === question.answer ? <span className="tiny" style={{ color: "var(--ok)", fontWeight: 700 }}> · Correct</span> : null}</span>
                    </div>
                  ))}
                </div>
                <p className="small muted" style={{ marginTop: 10, lineHeight: 1.7 }}>{question.explanation}{question.reference ? ` (${question.reference})` : ""}</p>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const totalAttempts = attempts.length;
  const average = totalAttempts ? Math.round(attempts.reduce((sum, attempt) => sum + pct(attempt.score, attempt.total), 0) / totalAttempts) : 0;

  return (
    <div>
      <PageHeader
        eyebrow={t("page.quizzes.eyebrow")}
        icon="quiz"
        title={t("page.quizzes.title")}
        description="Short quizzes on the Quran, prayer, hadith, the Prophet's life, adhkar and the Islamic calendar. Each answer comes with a clear explanation and a reference so you learn while you check yourself."
      />

      <div className="grid" style={{ marginBottom: 20 }}>
        <Card className="col-12">
          <div className="row-between">
            <div className="row-wrap" style={{ gap: 22 }}>
              <div className="stat"><span className="stat-value">{QUIZZES.length}</span><span className="stat-label">Topics</span></div>
              <div className="stat"><span className="stat-value">{totalQuestions}</span><span className="stat-label">Questions</span></div>
              <div className="stat"><span className="stat-value">{totalAttempts}</span><span className="stat-label">Quizzes taken</span></div>
              <div className="stat"><span className="stat-value">{totalAttempts ? `${average}%` : "Not yet"}</span><span className="stat-label">Average score</span></div>
            </div>
            <ReviewBadge status="pending" />
          </div>
        </Card>
      </div>

      {QUIZZES.length === 0 ? (
        <EmptyState icon="quiz" title="No quizzes yet" text="Quizzes will appear here when they are ready." />
      ) : (
        <div className="learn-grid">
          {QUIZZES.map((item) => {
            const stat = attemptStats.get(item.id);
            return (
              <article key={item.id} className="learn-card">
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <span className="learn-icon"><Icon name="quiz" /></span>
                  {stat ? <Badge tone="green" icon="checkCircle">Best {stat.best}/{item.questions.length}</Badge> : <Badge>New</Badge>}
                </div>
                <div className="tiny uppercase muted">{item.category}</div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <div className="row-wrap">
                  <Badge icon="list">{item.questions.length} questions</Badge>
                  <Badge icon="clock">{item.minutes} min</Badge>
                  {stat ? <Badge icon="refresh">{stat.count} {stat.count === 1 ? "attempt" : "attempts"}</Badge> : null}
                </div>
                <div className="row-wrap" style={{ marginTop: 6 }}>
                  <Button variant="primary" size="sm" icon="play" onClick={() => startQuiz(item.id)}>{stat ? "Try again" : "Start quiz"}</Button>
                  <Link href="/learn/" className="link small">Learn first <Icon name="arrowRight" size={13} /></Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="notice gold" style={{ marginTop: 22 }}>
        <Icon name="info" />
        <span>Quizzes are study aids written for Deen and are pending review by a qualified scholar. They check understanding, not religious rulings. Where a question touches on a ruling, follow the explanation and ask a scholar for details.</span>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Ornament } from "@/components/Brand";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, PageHeader, ProgressBar, ReviewBadge, SaveButton, SectionHead, Skeleton, Tooltip } from "@/components/ui";
import { LEARNING_CATEGORIES, LESSONS } from "@/content/learning";
import { getVersesByRefs } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { useAppStore, useHydrated } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { Lesson } from "@/lib/types";
import { cn, pct } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const CATEGORY_ICONS: Record<string, IconName> = {
  aqeedah: "shield",
  tawheed: "sun",
  fiqh: "scroll",
  tafsir: "book",
  seerah: "lamp",
  prophets: "star",
  sahabah: "user",
  history: "layers",
  names: "sparkle",
  manners: "checkCircle",
  halal: "shield",
  family: "home",
  finance: "grid",
};

function LearningHome() {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const completed = useAppStore((state) => state.learning.completed);
  const [category, setCategory] = useState<string>("all");

  const lessons = useMemo(() => (category === "all" ? LESSONS : LESSONS.filter((lesson) => lesson.categoryId === category)), [category]);
  const doneCount = LESSONS.filter((lesson) => completed.includes(lesson.id)).length;

  return (
    <div>
      <PageHeader
        eyebrow={t("page.learn.eyebrow")}
        icon="lamp"
        title={t("page.learn.title")}
        description="Thirteen subjects written in clear English for everyday Muslims. Every lesson shows the Quranic verses and references it is built on, and each study note is marked until a qualified scholar reviews it."
      />

      <div className="grid" style={{ marginBottom: 22 }}>
        <Card className="col-12">
          <div className="row-between" style={{ alignItems: "flex-start" }}>
            <div className="grow" style={{ minWidth: 220 }}>
              <h2>Your learning path</h2>
              <p className="small muted" style={{ marginTop: 4 }}>{hydrated ? `${doneCount} of ${LESSONS.length} lessons complete.` : "Loading your progress."} Start with Aqeedah and Tawheed, then move through worship, character and daily life.</p>
              <div className="row-wrap" style={{ marginTop: 12 }}>
                <Link href="/quizzes/" className="btn btn-secondary btn-sm"><Icon name="quiz" size={15} /> Test your knowledge</Link>
                <Link href="/tajweed/" className="btn btn-secondary btn-sm"><Icon name="wave" size={15} /> Tajweed lessons</Link>
              </div>
            </div>
            <div style={{ minWidth: 180, flex: "0 1 240px" }}>
              <div className="row-between small" style={{ marginBottom: 6 }}><span>Subjects</span><strong>{LEARNING_CATEGORIES.length}</strong></div>
              <ProgressBar value={pct(doneCount, LESSONS.length)} label="Learning progress" />
              <p className="tiny muted" style={{ marginTop: 6 }}>{pct(doneCount, LESSONS.length)}% of the learning path</p>
            </div>
          </div>
        </Card>
      </div>

      <SectionHead title="Choose a subject" description="Filter the lessons by subject. Each subject opens with its key beliefs, evidence and practical points." />
      <div className="row-wrap" style={{ marginBottom: 14 }}>
        <button type="button" className={cn("chip", category === "all" && "active")} onClick={() => setCategory("all")}>All subjects ({LESSONS.length})</button>
        {LEARNING_CATEGORIES.map((item) => (
          <button key={item.id} type="button" className={cn("chip", category === item.id && "active")} onClick={() => setCategory(item.id)}>
            {item.name}
          </button>
        ))}
      </div>

      <div className="learn-grid" style={{ marginBottom: 26 }}>
        {LEARNING_CATEGORIES.map((item) => {
          const count = LESSONS.filter((lesson) => lesson.categoryId === item.id).length;
          const active = category === item.id;
          return (
            <button key={item.id} type="button" className={cn("learn-card", active && "cat-card")} style={{ borderColor: active ? "var(--brand-2)" : undefined }} onClick={() => setCategory(active ? "all" : item.id)} aria-pressed={active}>
              <div className="row-between" style={{ alignItems: "flex-start" }}>
                <span className="learn-icon"><Icon name={CATEGORY_ICONS[item.id] || "lamp"} /></span>
                <span className="arabic-ui" lang="ar" dir="rtl" style={{ fontSize: "1.05rem", color: "var(--gold-strong)" }}>{item.arabicName}</span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <span className="tiny muted" style={{ marginTop: "auto" }}>{count} {count === 1 ? "lesson" : "lessons"} · tap to filter</span>
            </button>
          );
        })}
      </div>

      <SectionHead title={category === "all" ? "All lessons" : LEARNING_CATEGORIES.find((item) => item.id === category)?.name || "Lessons"} description={`${lessons.length} ${lessons.length === 1 ? "lesson" : "lessons"} ready to study.`} />
      {lessons.length === 0 ? (
        <EmptyState icon="lamp" title="No lesson in this subject yet" text="Choose another subject or view all lessons." action={<Button size="sm" onClick={() => setCategory("all")}>Show all lessons</Button>} />
      ) : (
        <div className="learn-grid">
          {lessons.map((lesson) => {
            const done = hydrated && completed.includes(lesson.id);
            const categoryName = LEARNING_CATEGORIES.find((item) => item.id === lesson.categoryId)?.name || "";
            return (
              <Link key={lesson.id} href={`/learn/?lesson=${lesson.id}`} className="learn-card">
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <span className="learn-icon"><Icon name={CATEGORY_ICONS[lesson.categoryId] || "lamp"} /></span>
                  {done ? <Badge tone="green" icon="check">Completed</Badge> : <Badge>{categoryName}</Badge>}
                </div>
                <h3>{lesson.title}</h3>
                <p>{lesson.summary}</p>
                <div className="row-wrap" style={{ marginTop: "auto" }}>
                  <Badge icon="clock">{lesson.minutes} min</Badge>
                  <Badge>{lesson.level}</Badge>
                </div>
                <span className="link small">Open lesson <Icon name="arrowRight" size={14} /></span>
              </Link>
            );
          })}
        </div>
      )}

      <div className="notice gold" style={{ marginTop: 22 }}>
        <Icon name="info" />
        <span>These lessons are study notes written for Deen and are marked as pending review. Quranic verses and hadith references are shown so you can check each point against the original sources. They are not a substitute for a qualified teacher or scholar.</span>
      </div>
    </div>
  );
}

function LessonView({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const completed = useAppStore((state) => state.learning.completed);
  const toggleLessonComplete = useAppStore((state) => state.toggleLessonComplete);
  const { celebrate } = useReward();
  const lesson: Lesson | undefined = LESSONS.find((item) => item.id === lessonId);
  const versesState = useAsync(() => (lesson ? getVersesByRefs(lesson.quranRefs) : Promise.resolve([])), [lessonId]);

  if (!lesson) {
    return (
      <EmptyState
        icon="lamp"
        title="Lesson not found"
        text="The lesson you asked for is not in this edition of the learning path."
        action={<Button icon="arrowLeft" onClick={() => router.push("/learn/")}>Back to all lessons</Button>}
      />
    );
  }

  const category = LEARNING_CATEGORIES.find((item) => item.id === lesson.categoryId);
  const done = hydrated && completed.includes(lesson.id);
  const currentIndex = LESSONS.findIndex((item) => item.id === lesson.id);
  const nextLesson = LESSONS[currentIndex + 1];
  const prevLesson = LESSONS[currentIndex - 1];

  return (
    <div>
      <div className="row-wrap hide-mobile" style={{ marginBottom: 14 }}>
        <Button variant="secondary" size="sm" icon="arrowLeft" onClick={() => router.push("/learn/")}>All lessons</Button>
        <span className="tiny muted">Lesson {currentIndex + 1} of {LESSONS.length}</span>
      </div>

      <PageHeader
        eyebrow={category ? `${category.name} · Learning path` : "Learning path"}
        icon={category ? CATEGORY_ICONS[category.id] || "lamp" : "lamp"}
        title={lesson.title}
        description={lesson.summary}
        actions={
          <>
            <SaveButton compact={false} label="Save to library" item={{ id: `lesson:${lesson.id}`, type: "lesson", title: lesson.title, subtitle: "Islamic Learning", snippet: lesson.summary, href: `/learn/?lesson=${lesson.id}` }} />
            <ReviewBadge status={lesson.reviewStatus} />
          </>
        }
      />

      <div className="lesson-layout">
        <div className="stack">
          <article className="card lesson-body">
            {lesson.sections.map((section, index) => (
              <section key={section.heading} id={`section-${index}`} style={{ marginTop: index === 0 ? 0 : 22, scrollMarginTop: 92 }}>
                <h3>{section.heading}</h3>
                <p>{section.body}</p>
                {section.bullets && section.bullets.length ? (
                  <ul>
                    {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                  </ul>
                ) : null}
              </section>
            ))}
          </article>

          {lesson.quranRefs.length > 0 ? (
            <Card>
              <SectionHead title="Quranic evidence" description="The verses this lesson points to, with Arabic and English meaning." />
              {versesState.loading ? (
                <div className="stack-sm">{[0, 1].map((i) => <Skeleton key={i} style={{ height: 130, borderRadius: 18 }} />)}</div>
              ) : versesState.error ? (
                <p className="small muted">The verses could not be loaded right now. Open the Quran reader to read {lesson.quranRefs.join(", ")}.</p>
              ) : (
                <div className="stack">
                  {(versesState.data || []).map(({ ref, surah, verse }) => (
                    <div key={ref} className="verse-card">
                      <div className="ref-ornament" style={{ marginBottom: 6 }}><Ornament size={24} /> {surah.translitName} {surah.id}:{verse.n}</div>
                      <p className="arabic arabic-quran" lang="ar" dir="rtl">{verse.ar}</p>
                      <p className="small" style={{ color: "var(--ink-2)", lineHeight: 1.75 }}>{verse.en}</p>
                      <div className="row-wrap" style={{ marginTop: 10 }}>
                        <Link href={`/quran/?surah=${surah.id}&ayah=${verse.n}`} className="link small">Open in Quran <Icon name="arrowRight" size={13} /></Link>
                        <SaveButton item={{ id: `quran:${surah.id}:${verse.n}`, type: "ayah", title: `${surah.translitName} ${surah.id}:${verse.n}`, subtitle: "Quran ayah with audio", snippet: verse.en.slice(0, 190), arabic: verse.ar, href: `/quran/?surah=${surah.id}&ayah=${verse.n}`, audio: true }} />
                      </div>
                    </div>
                  ))}
                  {(versesState.data || []).length === 0 ? <p className="small muted">No verse text could be matched to this lesson. References: {lesson.quranRefs.join(", ")}.</p> : null}
                </div>
              )}
            </Card>
          ) : null}

          <Card>
            <SectionHead title="Further references" description="Sources and background reading named in this lesson." />
            <div className="row-wrap">
              {lesson.references.map((ref) => <Badge key={ref} icon="scroll">{ref}</Badge>)}
            </div>
            <div className="row-wrap" style={{ marginTop: 16 }}>
              <Tooltip label={done ? "Mark this lesson as not complete" : "Mark this lesson as complete"}>
                <Button variant={done ? "primary" : "secondary"} icon={done ? "checkCircle" : "check"} onClick={() => { if (!done) celebrate("learn", { lessonName: lesson.title }); toggleLessonComplete(lesson.id, "learning"); }}>
                  {done ? "Completed" : "Mark lesson complete"}
                </Button>
              </Tooltip>
              {prevLesson ? <Button variant="ghost" icon="arrowLeft" onClick={() => router.push(`/learn/?lesson=${prevLesson.id}`)}>Previous lesson</Button> : null}
              {nextLesson ? <Button variant="secondary" iconRight="arrowRight" onClick={() => router.push(`/learn/?lesson=${nextLesson.id}`)}>Next lesson</Button> : null}
            </div>
          </Card>
        </div>

        <aside className="stack sticky-side">
          <Card>
            <h3>Lesson outline</h3>
            <nav className="toc" style={{ marginTop: 8 }}>
              {lesson.sections.map((section, index) => <a key={section.heading} href={`#section-${index}`}>{index + 1}. {section.heading}</a>)}
              {lesson.quranRefs.length ? <a href="#quran-evidence">Quranic evidence</a> : null}
            </nav>
            <div className="divider" />
            <div className="row-wrap"><Badge icon="clock">{lesson.minutes} min read</Badge><Badge>{lesson.level}</Badge></div>
            {category ? (
              <>
                <p className="tiny muted" style={{ marginTop: 10 }}>Subject</p>
                <p className="small" style={{ fontWeight: 650 }}>{category.name} <span className="arabic-ui" style={{ color: "var(--muted)" }}>{category.arabicName}</span></p>
              </>
            ) : null}
            {done ? <div className="notice" style={{ marginTop: 12 }}><Icon name="checkCircle" /><span>You have marked this lesson complete. Review it any time.</span></div> : null}
          </Card>
          <Card>
            <h3>Review status</h3>
            <p className="small muted" style={{ marginTop: 6 }}>Authored by the Deen team and awaiting review by a qualified Sunni scholar. The evidence section lets you verify each point.</p>
            <div style={{ marginTop: 10 }}><ReviewBadge status={lesson.reviewStatus} /></div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function LearningContent() {
  const params = useSearchParams();
  const lessonId = params.get("lesson");
  if (lessonId) return <LessonView lessonId={lessonId} />;
  return <LearningHome />;
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening the learning path</span></div>}>
      <LearningContent />
    </Suspense>
  );
}

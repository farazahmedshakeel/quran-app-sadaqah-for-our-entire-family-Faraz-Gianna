"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Ornament } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, PageHeader, ProgressBar, ReviewBadge, SaveButton, SectionHead, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { TAJWEED_LESSONS } from "@/content/tajweed";
import { ayahAudioUrl, getQuranIndex, getVersesByRefs } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { useAppStore, useHydrated } from "@/lib/store";
import { useReward } from "@/lib/rewards";
import type { TajweedLesson } from "@/lib/types";
import { pct } from "@/lib/utils";

function TajweedHome() {
  const hydrated = useHydrated();
  const completed = useAppStore((state) => state.learning.completed);
  const doneCount = TAJWEED_LESSONS.filter((lesson) => completed.includes(`tajweed:${lesson.id}`)).length;

  return (
    <div>
      <PageHeader
        eyebrow="Tajweed"
        icon="wave"
        title="Recite with care and beauty"
        description="Eight structured lessons on the rules of recitation, from where letters are made to the rules of noon, meem, madd and stopping. Each lesson includes Quran examples with audio and a short study text."
      />

      <Card style={{ marginBottom: 22 }}>
        <div className="row-between" style={{ alignItems: "flex-start" }}>
          <div className="grow" style={{ minWidth: 220 }}>
            <h2>Your tajweed path</h2>
            <p className="small muted" style={{ marginTop: 4 }}>{hydrated ? `${doneCount} of ${TAJWEED_LESSONS.length} lessons complete.` : "Loading your progress."} Work through the lessons in order. The first two build the foundation for every rule that follows.</p>
            <div className="row-wrap" style={{ marginTop: 12 }}>
              <Link href="/memorize/" className="btn btn-secondary btn-sm"><Icon name="memorize" size={15} /> Memorization tools</Link>
              <Link href="/quran/" className="link small">Read the Quran <Icon name="arrowRight" size={14} /></Link>
            </div>
          </div>
          <div style={{ minWidth: 170, flex: "0 1 220px" }}>
            <div className="row-between small" style={{ marginBottom: 6 }}><span>Progress</span><strong>{doneCount}/{TAJWEED_LESSONS.length}</strong></div>
            <ProgressBar value={pct(doneCount, TAJWEED_LESSONS.length)} tone="gold" label="Tajweed progress" />
            <p className="tiny muted" style={{ marginTop: 6 }}>{pct(doneCount, TAJWEED_LESSONS.length)}% complete</p>
          </div>
        </div>
      </Card>

      <div className="learn-grid">
        {TAJWEED_LESSONS.map((lesson) => {
          const done = hydrated && completed.includes(`tajweed:${lesson.id}`);
          return (
            <Link key={lesson.id} href={`/tajweed/?lesson=${lesson.id}`} className="learn-card">
              <div className="row-between" style={{ alignItems: "flex-start" }}>
                <span className="step-num" style={{ width: 38, height: 38, fontSize: "1.05rem" }}>{lesson.order}</span>
                {done ? <Badge tone="green" icon="check">Completed</Badge> : <Badge>{lesson.level}</Badge>}
              </div>
              <div className="arabic-ui" lang="ar" dir="rtl" style={{ fontSize: "1.1rem", color: "var(--gold-strong)", textAlign: "left" }}>{lesson.arabicTitle}</div>
              <h3>{lesson.title}</h3>
              <p>{lesson.summary}</p>
              <div className="row-wrap" style={{ marginTop: "auto" }}>
                <Badge icon="clock">{lesson.minutes} min</Badge>
                <Badge icon="wave">{lesson.examples.length} examples</Badge>
              </div>
              <span className="link small">Open lesson <Icon name="arrowRight" size={14} /></span>
            </Link>
          );
        })}
      </div>

      <div className="notice gold" style={{ marginTop: 22 }}>
        <Icon name="info" />
        <span>Tajweed is a practical skill. These lessons are study notes awaiting review by a qualified teacher, and they do not replace sitting with a teacher who can listen to your recitation and correct it.</span>
      </div>
    </div>
  );
}

function TajweedLessonView({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const toast = useToast();
  const completed = useAppStore((state) => state.learning.completed);
  const toggleLessonComplete = useAppStore((state) => state.toggleLessonComplete);
  const { celebrate } = useReward();
  const reciterId = useAppStore((state) => state.settings.reciterId);
  const lesson: TajweedLesson | undefined = TAJWEED_LESSONS.find((item) => item.id === lessonId);
  const refs = useMemo(() => (lesson ? Array.from(new Set(lesson.examples.map((example) => example.ref))) : []), [lesson]);
  const versesState = useAsync(() => getVersesByRefs(refs), [lessonId]);
  const indexState = useAsync(getQuranIndex, []);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    audioRef.current = audio;
    const onEnded = () => setPlaying(null);
    const onError = () => {
      setPlaying(null);
      setAudioError("The audio did not load. Check your connection and try again.");
    };
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.pause();
    setPlaying(null);
    setAudioError(null);
  }, [lessonId]);

  if (!lesson) {
    return <EmptyState icon="wave" title="Lesson not found" text="The tajweed lesson you asked for is not in this edition." action={<Button icon="arrowLeft" onClick={() => router.push("/tajweed/")}>Back to tajweed lessons</Button>} />;
  }

  const done = hydrated && completed.includes(`tajweed:${lesson.id}`);
  const index = TAJWEED_LESSONS.findIndex((item) => item.id === lesson.id);
  const prev = TAJWEED_LESSONS[index - 1];
  const next = TAJWEED_LESSONS[index + 1];
  const completeKey = `tajweed:${lesson.id}`;

  const toggleAudio = async (ref: string, global: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    if (playing === ref) {
      audio.pause();
      setPlaying(null);
      return;
    }
    const verse = versesState.data?.find((item) => item.ref === ref)?.verse;
    const reciters = indexState.data?.reciters || [];
    audio.src = ayahAudioUrl(verse?.global || global, reciterId, reciters);
    try {
      await audio.play();
      setPlaying(ref);
    } catch {
      setAudioError("The audio did not load. Check your connection and try again.");
      setPlaying(null);
    }
  };

  return (
    <div>
      <div className="row-wrap hide-mobile" style={{ marginBottom: 14 }}>
        <Button variant="secondary" size="sm" icon="arrowLeft" onClick={() => router.push("/tajweed/")}>All tajweed lessons</Button>
        <span className="tiny muted">Lesson {lesson.order} of {TAJWEED_LESSONS.length}</span>
      </div>

      <PageHeader
        eyebrow="Tajweed"
        icon="wave"
        title={lesson.title}
        description={lesson.summary}
        actions={
          <>
            <SaveButton compact={false} label="Save to library" item={{ id: `tajweed:${lesson.id}`, type: "tajweed", title: lesson.title, subtitle: "Tajweed lesson", snippet: lesson.summary, href: `/tajweed/?lesson=${lesson.id}` }} />
            <ReviewBadge status={lesson.reviewStatus} />
          </>
        }
      />

      <div className="lesson-layout">
        <div className="stack">
          <article className="card">
            <div className="row-wrap" style={{ marginBottom: 12 }}>
              <Badge tone="gold" icon="wave">Lesson {lesson.order}</Badge>
              <Badge>{lesson.level}</Badge>
              <Badge icon="clock">{lesson.minutes} min</Badge>
              <span className="arabic-ui" lang="ar" dir="rtl" style={{ marginLeft: "auto", fontSize: "1.35rem", color: "var(--gold-strong)" }}>{lesson.arabicTitle}</span>
            </div>
            <div className="lesson-body">
              {lesson.sections.map((section, sectionIndex) => (
                <section key={section.heading} id={`section-${sectionIndex}`} style={{ marginTop: sectionIndex === 0 ? 0 : 22 }}>
                  <h3>{section.heading}</h3>
                  <p>{section.body}</p>
                  {section.bullets && section.bullets.length ? (
                    <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
                  ) : null}
                </section>
              ))}
            </div>
          </article>

          <Card id="examples">
            <SectionHead title="Quran examples" description="Listen to the ayah, then read the note. The audio plays the whole ayah with the reciter chosen in settings." />
            {audioError ? <div className="notice rose" style={{ marginBottom: 12 }}><Icon name="alert" /><span>{audioError}</span></div> : null}
            {versesState.loading ? (
              <div className="stack-sm">{[0, 1].map((i) => <Skeleton key={i} style={{ height: 140, borderRadius: 18 }} />)}</div>
            ) : versesState.error ? (
              <p className="small muted">The examples could not be loaded. Open the Quran reader and read {refs.join(", ")}.</p>
            ) : (
              <div className="stack">
                {lesson.examples.map((example) => {
                  const match = (versesState.data || []).find((item) => item.ref === example.ref);
                  const isPlaying = playing === example.ref;
                  return (
                    <div key={`${example.ref}-${example.note}`} className="example-card">
                      <div className="row-between" style={{ alignItems: "flex-start", marginBottom: 8 }}>
                        <span className="ref-ornament"><Ornament size={22} /> {match ? `${match.surah.translitName} ${match.surah.id}:${match.verse.n}` : `Quran ${example.ref}`}</span>
                        <div className="row" style={{ gap: 6 }}>
                          <Tooltip label={isPlaying ? "Pause the ayah" : "Listen to this ayah"}>
                            <Button variant={isPlaying ? "primary" : "secondary"} size="sm" icon={isPlaying ? "pause" : "play"} onClick={() => void toggleAudio(example.ref, match?.verse.global || 0)} disabled={!match && !indexState.data}>
                              {isPlaying ? "Pause" : "Listen"}
                            </Button>
                          </Tooltip>
                          {match ? (
                            <Tooltip label="Open this ayah in the Quran reader">
                              <Link href={`/quran/?surah=${match.surah.id}&ayah=${match.verse.n}`} className="btn btn-ghost btn-icon btn-sm" aria-label="Open in Quran"><Icon name="book" size={15} /></Link>
                            </Tooltip>
                          ) : null}
                        </div>
                      </div>
                      {match ? <p className="arabic arabic-quran" lang="ar" dir="rtl">{match.verse.ar}</p> : null}
                      <p className="small muted" style={{ margin: "4px 0 10px" }}>{example.note}</p>
                      {match ? (
                        <>
                          <p className="small" style={{ color: "var(--ink-2)", lineHeight: 1.75, marginBottom: 10 }}>{match.verse.en}</p>
                          <SaveButton
                            item={{ id: `quran:${match.surah.id}:${match.verse.n}`, type: "ayah", title: `${match.surah.translitName} ${match.surah.id}:${match.verse.n}`, subtitle: `Tajweed example · ${lesson.title}`, snippet: match.verse.en.slice(0, 190), arabic: match.verse.ar, href: `/quran/?surah=${match.surah.id}&ayah=${match.verse.n}`, audio: true }}
                          />
                        </>
                      ) : <p className="tiny muted">The verse text for {example.ref} could not be loaded right now.</p>}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="tiny muted" style={{ marginTop: 12 }}>These notes describe recitation rules. The audio is the full ayah and helps you hear the rule in context. Isolated letter practice needs a teacher or a recognised tajweed course.</p>
          </Card>

          <Card>
            <SectionHead title="References for this lesson" description="Classical and contemporary works on tajweed." />
            <div className="row-wrap">{lesson.references.map((ref) => <Badge key={ref} icon="scroll">{ref}</Badge>)}</div>
            <div className="row-wrap" style={{ marginTop: 16 }}>
              <Button variant={done ? "primary" : "secondary"} icon={done ? "checkCircle" : "check"} onClick={() => { if (!done) celebrate("tajweed", { lessonName: lesson.title }); toggleLessonComplete(completeKey, "tajweed"); }}>{done ? "Completed" : "Mark lesson complete"}</Button>
              {prev ? <Button variant="ghost" icon="arrowLeft" onClick={() => router.push(`/tajweed/?lesson=${prev.id}`)}>Previous</Button> : null}
              {next ? <Button variant="secondary" iconRight="arrowRight" onClick={() => router.push(`/tajweed/?lesson=${next.id}`)}>Next lesson</Button> : null}
            </div>
          </Card>
        </div>

        <aside className="stack sticky-side">
          <Card>
            <h3>In this lesson</h3>
            <nav className="toc" style={{ marginTop: 8 }}>
              {lesson.sections.map((section, sectionIndex) => <a key={section.heading} href={`#section-${sectionIndex}`}>{sectionIndex + 1}. {section.heading}</a>)}
              <a href="#examples">Quran examples</a>
            </nav>
            <div className="divider" />
            <div className="row-wrap"><Badge icon="clock">{lesson.minutes} min</Badge><Badge>{lesson.level}</Badge></div>
          </Card>
          <Card>
            <h3>All lessons</h3>
            <nav className="toc" style={{ marginTop: 8 }}>
              {TAJWEED_LESSONS.map((item) => (
                <Link key={item.id} href={`/tajweed/?lesson=${item.id}`} style={{ color: item.id === lesson.id ? "var(--brand-2)" : undefined, fontWeight: item.id === lesson.id ? 700 : 500 }}>
                  {item.order}. {item.title}
                </Link>
              ))}
            </nav>
          </Card>
          {!hydrated ? null : done ? <div className="notice"><Icon name="checkCircle" /><span>Marked complete. Return any time to review the examples.</span></div> : null}
        </aside>
      </div>
      <Toast message={toast.message} />
    </div>
  );
}

function TajweedContent() {
  const params = useSearchParams();
  const lessonId = params.get("lesson");
  if (lessonId) return <TajweedLessonView lessonId={lessonId} />;
  return <TajweedHome />;
}

export default function TajweedPage() {
  return (
    <Suspense fallback={<div className="loading-block"><span className="spinner" /><span>Opening tajweed lessons</span></div>}>
      <TajweedContent />
    </Suspense>
  );
}

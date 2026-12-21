import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Download,
  Flame,
  Layers,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { ALL_LESSONS, COURSES, getLessonById } from '../data/curriculum';
import { AUDIO_CLIP_COUNT } from '../data/audioManifest';
import { useProgress } from '../context/ProgressContext';
import { isLessonMastered } from '../store/progressStore';
import { buildDailyPlan } from '../utils/dailyPlan';
import { SpeakButton } from '../components/SpeakButton';
import type { HskLevel, MistakeEntry } from '../types/curriculum';

const HANZI_SEGMENT_RE = /[\u4e00-\u9fff]+(?:[，。？！、\s]*[\u4e00-\u9fff]+)*/;

function resolveMistakeLesson(lessonId: string) {
  const baseId = lessonId.replace(/-r[1-3]$/, '');
  return getLessonById(baseId);
}

function extractMistakeAudio(m: MistakeEntry): string | null {
  if (m.audioText && m.audioText.trim()) return m.audioText.trim();
  for (const field of [m.expectedAnswer, m.prompt, m.explanationEs]) {
    const match = field?.match(HANZI_SEGMENT_RE);
    if (match?.[0]) return match[0].trim();
  }
  return null;
}

export function ProgressPage() {
  const {
    state,
    displayStreak,
    dueCardsCount,
    awardXp,
    clearMistake,
    clearMistakesAll,
    patchSettings,
    getExportJson,
    importJson,
    resetAll,
  } = useProgress();
  const [searchParams] = useSearchParams();
  const focusMistakes = searchParams.get('section') === 'mistakes';
  const [msg, setMsg] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<HskLevel>(() => buildDailyPlan(state).currentLevel);
  const [reviewingMistakes, setReviewingMistakes] = useState(false);
  const [reviewReveal, setReviewReveal] = useState(false);
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const mistakesRef = useRef<HTMLElement | null>(null);

  const dailyPlan = useMemo(() => buildDailyPlan(state), [state]);
  const mistakes = useMemo(
    () => Object.values(state.mistakes).sort((a, b) => b.lastSeenAt - a.lastSeenAt),
    [state.mistakes]
  );
  const showMistakesOnTop = mistakes.length > 0 || focusMistakes;

  useEffect(() => {
    if (focusMistakes && mistakesRef.current) {
      mistakesRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusMistakes]);

  const activeReviewMistake = useMemo(() => {
    if (mistakes.length === 0) return null;
    const unskipped = mistakes.find((m) => !skippedIds.includes(m.id));
    return unskipped ?? mistakes[0];
  }, [mistakes, skippedIds]);
  const activeReviewIndex = activeReviewMistake
    ? mistakes.findIndex((m) => m.id === activeReviewMistake.id)
    : -1;

  const masteredCount = ALL_LESSONS.filter((l) => isLessonMastered(state.completedLessons[l.id])).length;
  const totalLessons = ALL_LESSONS.length;
  const overallPct = totalLessons > 0 ? Math.round((masteredCount / totalLessons) * 100) : 0;
  const totalSrsCards = Object.keys(state.srsCards).length;
  const nextUnmasteredId = ALL_LESSONS.find((l) => !isLessonMastered(state.completedLessons[l.id]))?.id;

  const activeCourse = COURSES.find((c) => c.level === selectedLevel) ?? COURSES[0];

  const handleExport = () => {
    const blob = new Blob([getExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nihaoes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Backup exportado correctamente.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJson(text);
    setMsg(res.ok ? '¡Progreso restaurado!' : res.error ?? 'Error al importar.');
    e.target.value = '';
  };

  const renderMistakesSection = (prominent: boolean) => (
    <section
      ref={mistakesRef}
      className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${
        prominent
          ? 'border-[#F2E0BC] bg-gradient-to-br from-[#FFFBF2] to-white shadow-xs'
          : 'border-[#E8E1D5] bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[#1E242B]">
            <AlertTriangle
              size={18}
              className={mistakes.length > 0 ? 'text-[#D4942A]' : 'text-[#1F7A63]'}
            />
            <span>Cuaderno de errores ({mistakes.length})</span>
          </h2>
          {mistakes.length > 0 && (
            <p className="text-xs text-[#7D5310]">
              Si aciertas un ejercicio a la primera en el futuro, se borra solo de esta lista.
            </p>
          )}
        </div>

        {mistakes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setReviewingMistakes((r) => !r);
                setReviewReveal(false);
                setSkippedIds([]);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold transition cursor-pointer ${
                reviewingMistakes
                  ? 'border border-[#E8E1D5] bg-white text-[#1E242B]'
                  : 'bg-[#D4942A] text-white hover:bg-[#9C6615]'
              }`}
            >
              {reviewingMistakes ? (
                <span>Ver lista</span>
              ) : (
                <>
                  <Sparkles size={13} />
                  <span>Repasar ahora</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                clearMistakesAll();
                setReviewingMistakes(false);
                setReviewReveal(false);
                setSkippedIds([]);
              }}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-3 text-xs font-semibold text-[#737C88] hover:border-[#C83E37]/40 hover:text-[#9F2E28] cursor-pointer"
            >
              <Trash2 size={12} />
              <span>Limpiar todos</span>
            </button>
          </div>
        )}
      </div>

      {mistakes.length === 0 ? (
        <div className="flex items-center gap-2 rounded-2xl border border-[#C6E4D4] bg-[#F5FBF8] px-4 py-3 text-xs sm:text-sm font-bold text-[#1F7A63]">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>
            {reviewingMistakes ? '¡Todos los errores repasados!' : '¡Sin errores pendientes!'}
          </span>
        </div>
      ) : reviewingMistakes && activeReviewMistake ? (
        (() => {
          const m = activeReviewMistake;
          const lesson = resolveMistakeLesson(m.lessonId);
          const audioText = extractMistakeAudio(m);
          return (
            <div className="rounded-2xl border border-[#F2E0BC] bg-white p-5 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#FAF8F4] border border-[#E8E1D5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#5B6470]">
                    Error {activeReviewIndex + 1} de {mistakes.length}
                  </span>
                  <span className="rounded-full bg-[#FCECE9] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9F2E28]">
                    {lesson ? `${m.level} · ${lesson.titleEs}` : `${m.level} · Práctica mixta`}
                  </span>
                  {m.count > 1 && (
                    <span className="rounded-full bg-[#FDF5E6] border border-[#F2E0BC] px-2 py-0.5 text-[10px] font-bold text-[#9C6615]">
                      Fallado {m.count}x
                    </span>
                  )}
                </div>
                {audioText && <SpeakButton text={audioText} size="sm" showSlow label="Escuchar" />}
              </div>

              <p className="text-base sm:text-lg font-extrabold text-[#1E242B] leading-snug">
                {m.prompt}
              </p>

              {!reviewReveal ? (
                <button
                  type="button"
                  onClick={() => setReviewReveal(true)}
                  className="inline-flex h-11 w-full sm:w-auto items-center justify-center rounded-full bg-[#1E242B] px-6 text-sm font-extrabold text-white hover:bg-[#333D47] cursor-pointer"
                >
                  Ver respuesta correcta
                </button>
              ) : (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#F2C6BF] bg-[#FCECE9] px-3.5 py-2.5 text-xs text-[#9F2E28]">
                      <span className="block text-[10px] font-bold uppercase opacity-80">
                        Tu fallo anterior
                      </span>
                      <strong className="text-sm">{m.userAnswer}</strong>
                    </div>
                    <div className="rounded-xl border border-[#C6E4D4] bg-[#E6F4F0] px-3.5 py-2.5 text-xs text-[#1F7A63]">
                      <span className="block text-[10px] font-bold uppercase opacity-80">
                        Correcta
                      </span>
                      <strong className="text-sm">{m.expectedAnswer}</strong>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5B6470]">{m.explanationEs}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        clearMistake(m.id);
                        awardXp(5);
                        setReviewReveal(false);
                        setSkippedIds((prev) => prev.filter((id) => id !== m.id));
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1F7A63] px-5 text-xs font-extrabold text-white hover:bg-[#175B4A] cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      <span>✓ ¡Ya lo domino! (+5 XP)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSkippedIds((prev) =>
                          prev.includes(m.id) ? [...prev.filter((id) => id !== m.id), m.id] : [...prev, m.id]
                        );
                        setReviewReveal(false);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-4 text-xs font-bold text-[#5B6470] hover:border-[#D4942A] cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      <span>↻ Repasar luego</span>
                    </button>
                    {lesson && (
                      <Link
                        to={`/lesson/${lesson.id}?tab=vocab`}
                        className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-bold text-[#C83E37] hover:underline"
                      >
                        <span>Ir a la lección</span>
                        <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()
      ) : (
        <div className="space-y-3">
          {mistakes.map((m) => {
            const lesson = resolveMistakeLesson(m.lessonId);
            const audioText = extractMistakeAudio(m);
            return (
              <div
                key={m.id}
                className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-2.5 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#FCECE9] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9F2E28]">
                      {lesson ? `${m.level} · ${lesson.titleEs}` : `${m.level} · Práctica mixta`}
                    </span>
                    {m.count > 1 && (
                      <span className="rounded-full bg-[#FDF5E6] border border-[#F2E0BC] px-2 py-0.5 text-[10px] font-bold text-[#9C6615]">
                        Fallado {m.count}x
                      </span>
                    )}
                  </div>
                  {audioText && <SpeakButton text={audioText} size="sm" />}
                </div>

                <p className="text-sm font-extrabold text-[#1E242B] leading-snug">{m.prompt}</p>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center rounded-lg border border-[#F2C6BF] bg-[#FCECE9] px-2.5 py-1 font-semibold text-[#9F2E28]">
                    ✗ Pusiste: {m.userAnswer}
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-[#C6E4D4] bg-[#E6F4F0] px-2.5 py-1 font-bold text-[#1F7A63]">
                    ✓ Correcta: {m.expectedAnswer}
                  </span>
                </div>

                <p className="text-xs text-[#5B6470]">{m.explanationEs}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F3EEE5] pt-2.5">
                  {lesson ? (
                    <Link
                      to={`/lesson/${lesson.id}?tab=vocab`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#C83E37] hover:underline"
                    >
                      <span>Ir a la lección</span>
                      <ArrowRight size={13} />
                    </Link>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => clearMistake(m.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#B8DCCB] bg-[#E6F4F0] px-3.5 text-xs font-extrabold text-[#1F7A63] hover:bg-[#1F7A63] hover:text-white transition cursor-pointer"
                  >
                    <CheckCircle2 size={13} />
                    <span>✓ Ya lo sé</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B]">Tu progreso real</h1>
        <p className="text-xs sm:text-sm text-[#5B6470]">
          Solo cuentan como <strong>Dominadas</strong> las lecciones con al menos 1 ronda aprobada (≥80%).
        </p>
      </div>

      {showMistakesOnTop && renderMistakesSection(true)}

      {/* 4 Summary KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B6470]">
            <BookOpen size={14} className="text-[#C83E37]" />
            <span>Lecciones dominadas</span>
          </div>
          <p className="text-2xl font-extrabold text-[#1E242B]">
            {masteredCount} <span className="text-sm font-semibold text-[#737C88]">/ {totalLessons}</span>
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EEE5]">
            <div className="h-full rounded-full bg-[#1F7A63]" style={{ width: `${overallPct}%` }} />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B6470]">
            <Layers size={14} className="text-[#7C4D8B]" />
            <span>Palabras estudiadas (SRS)</span>
          </div>
          <p className="text-2xl font-extrabold text-[#1E242B]">{totalSrsCards}</p>
          <p className="text-[11px] font-semibold text-[#737C88]">
            {dueCardsCount > 0 ? `${dueCardsCount} pendientes de repasar hoy` : 'Al día hoy ✓'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B6470]">
            <CalendarCheck2 size={14} className="text-[#1F7A63]" />
            <span>Plan de Hoy</span>
          </div>
          <p className="text-2xl font-extrabold text-[#1E242B]">
            {dailyPlan.closedForToday ? (
              <span className="text-[#1F7A63]">
                {`${dailyPlan.completedSessionsTotal} sesión${dailyPlan.completedSessionsTotal === 1 ? '' : 'es'} ✓`}
              </span>
            ) : (
              <>
                {dailyPlan.completedCount}{' '}
                <span className="text-sm font-semibold text-[#737C88]">/ {dailyPlan.totalCount}</span>
              </>
            )}
          </p>
          <p className="text-[11px] font-bold text-[#9F2E28] truncate">
            {dailyPlan.isExtraSession && dailyPlan.sessionsCompletedToday > 0
              ? `📍 ${dailyPlan.nextLessonTitleEs} · ${dailyPlan.sessionsCompletedToday} hecha${dailyPlan.sessionsCompletedToday === 1 ? '' : 's'} hoy`
              : `📍 ${dailyPlan.nextLessonTitleEs}`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B6470]">
            <Flame size={14} className="text-[#D4942A]" />
            <span>Racha y XP</span>
          </div>
          <p className="text-2xl font-extrabold text-[#1E242B]">
            {displayStreak} <span className="text-sm font-semibold text-[#737C88]">días</span>
          </p>
          <p className="text-[11px] font-bold text-[#1F7A63]">{state.xp} XP totales</p>
        </div>
      </div>

      {/* Full lesson map by level */}
      <section className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#1E242B]">Mapa completo de lecciones</h2>
            <p className="text-xs text-[#5B6470]">Pulsa cualquier lección para abrirla o ver sus rondas R1 / R2 / R3.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COURSES.map((c) => {
              const lessons = c.units.flatMap((u) => u.lessons);
              const done = lessons.filter((l) => isLessonMastered(state.completedLessons[l.id])).length;
              const active = c.level === selectedLevel;
              return (
                <button
                  key={c.level}
                  type="button"
                  onClick={() => setSelectedLevel(c.level)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? 'border-[#1E242B] bg-[#1E242B] text-white'
                      : 'border-[#E8E1D5] bg-[#FAF8F4] text-[#5B6470] hover:border-[#C83E37]/40'
                  }`}
                >
                  {c.level} ({done}/{lessons.length})
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          {activeCourse.units.map((u) => {
            const tutorDone = Boolean(state.tutorSessions[u.id]?.validated);
            return (
              <div key={u.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#5B6470]">
                    Unidad {u.order} · {u.titleEs}
                  </h3>
                  {tutorDone && (
                    <span className="rounded-full bg-[#E6F4F0] px-2.5 py-0.5 text-[10px] font-bold text-[#1F7A63]">
                      Profe validado ✓
                    </span>
                  )}
                </div>
                <div className="divide-y divide-[#F3EEE5] rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4]/50 overflow-hidden">
                  {u.lessons.map((lesson) => {
                    const prog = state.completedLessons[lesson.id];
                    const mastered = isLessonMastered(prog);
                    const attemptedNotMastered = Boolean(prog) && !mastered;
                    const isNext = !mastered && lesson.id === nextUnmasteredId;
                    const rounds = prog?.roundsCompleted ?? [];
                    return (
                      <Link
                        key={lesson.id}
                        to={`/lesson/${lesson.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 hover:bg-[#FFF8F6] transition"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold text-[#737C88]">
                              {u.order}.{lesson.order}
                            </span>
                            <span className="text-sm font-bold text-[#1E242B] truncate">
                              {lesson.titleEs}
                            </span>
                            {lesson.id === dailyPlan.nextLessonId && (
                              <span className="rounded-full bg-[#FCECE9] px-2 py-0.5 text-[10px] font-extrabold text-[#9F2E28]">
                                Tema de hoy
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#737C88]">
                            {lesson.titlePinyin} · <span className="hanzi-font">{lesson.titleZh}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1">
                            {([1, 2, 3] as const).map((r) => (
                              <span
                                key={r}
                                className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  rounds.includes(r)
                                    ? 'bg-[#1F7A63] text-white'
                                    : 'bg-[#F3EEE5] text-[#8A929E]'
                                }`}
                              >
                                R{r}
                              </span>
                            ))}
                          </div>
                          {prog && (
                            <span className="text-xs font-extrabold text-[#5B6470] w-10 text-right">
                              {prog.bestScore}%
                            </span>
                          )}
                          {mastered ? (
                            <span className="rounded-full bg-[#E6F4F0] border border-[#B8DCCB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F7A63]">
                              ✓ Dominada
                            </span>
                          ) : attemptedNotMastered ? (
                            <span className="rounded-full bg-[#FDF5E6] border border-[#F2E0BC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9C6615]">
                              En curso
                            </span>
                          ) : isNext ? (
                            <span className="rounded-full bg-[#C83E37] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              Siguiente
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#F3EEE5] px-2.5 py-0.5 text-[10px] font-bold text-[#737C88]">
                              Pendiente
                            </span>
                          )}
                          <ArrowRight size={14} className="text-[#8A929E]" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F3EEE5] pt-3 text-xs text-[#5B6470]">
          <span>
            Examen {activeCourse.level}:{' '}
            <strong>
              {state.examResults[activeCourse.level]
                ? `${state.examResults[activeCourse.level]!.bestScore}% (${state.examResults[activeCourse.level]!.passed ? 'Aprobado' : 'No aprobado'})`
                : 'Pendiente'}
            </strong>
          </span>
          {state.examResults[activeCourse.level]?.passed && (
            <span className="inline-flex items-center gap-1 font-bold text-[#1F7A63]">
              <Award size={14} /> Certificado {activeCourse.level}
            </span>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Volume2 size={17} className="text-[#1F7A63]" />
            <span>Audio neuronal nativo zh-CN: {AUDIO_CLIP_COUNT} clips MP3 locales</span>
          </div>
          <button
            type="button"
            onClick={() => patchSettings({ audioEngine: state.settings.audioEngine === 'browser' ? 'native' : 'browser' })}
            className="rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-3 py-1 text-xs font-bold cursor-pointer"
          >
            Motor: {state.settings.audioEngine === 'browser' ? 'Navegador' : 'Nativo MP3'}
          </button>
        </div>
        <p className="text-xs text-[#5B6470]">La voz nunca cae en español/inglés si no existe una voz china instalada.</p>
      </section>

      {!showMistakesOnTop && renderMistakesSection(false)}

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <h2 className="text-base font-extrabold">Copia de seguridad local (JSON)</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExport} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1E242B] px-5 text-xs font-bold text-white cursor-pointer">
            <Download size={14} /> Exportar backup
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-5 text-xs font-bold cursor-pointer">
            <Upload size={14} /> Importar backup
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Seguro que quieres borrar todo tu progreso local de NihaoES?')) resetAll();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#F2C6BF] bg-[#FCECE9] px-5 text-xs font-bold text-[#9F2E28] cursor-pointer"
          >
            <Trash2 size={14} /> Reiniciar progreso
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </div>
        {msg && <p className="text-xs font-bold text-[#1F7A63]">{msg}</p>}
      </section>
    </div>
  );
}

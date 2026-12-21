import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Download,
  Flame,
  Layers,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { ALL_LESSONS, COURSES } from '../data/curriculum';
import { AUDIO_CLIP_COUNT } from '../data/audioManifest';
import { useProgress } from '../context/ProgressContext';
import { isLessonMastered } from '../store/progressStore';
import { buildDailyPlan } from '../utils/dailyPlan';
import type { HskLevel } from '../types/curriculum';

export function ProgressPage() {
  const {
    state,
    displayStreak,
    dueCardsCount,
    clearMistake,
    patchSettings,
    getExportJson,
    importJson,
    resetAll,
  } = useProgress();
  const [msg, setMsg] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<HskLevel>(() => buildDailyPlan(state).currentLevel);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const dailyPlan = useMemo(() => buildDailyPlan(state), [state]);
  const mistakes = Object.values(state.mistakes);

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

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B]">Tu progreso real</h1>
        <p className="text-xs sm:text-sm text-[#5B6470]">
          Solo cuentan como <strong>Dominadas</strong> las lecciones con al menos 1 ronda aprobada (≥80%).
        </p>
      </div>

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
            {dailyPlan.completedCount} <span className="text-sm font-semibold text-[#737C88]">/ {dailyPlan.totalCount}</span>
          </p>
          <p className="text-[11px] font-bold text-[#9F2E28] truncate">
            📍 {dailyPlan.nextLessonTitleEs}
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

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <h2 className="text-base font-extrabold">Cuaderno de errores ({mistakes.length})</h2>
        {mistakes.length === 0 ? (
          <p className="text-xs text-[#1F7A63] flex items-center gap-1.5"><CheckCircle2 size={14} /> ¡Sin errores pendientes!</p>
        ) : (
          <div className="space-y-2">
            {mistakes.slice(0, 15).map((m) => (
              <div key={m.id} className="rounded-xl border border-[#E8E1D5] bg-[#FAF8F4] p-3 flex items-start justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-[#1E242B]">{m.prompt}</p>
                  <p className="text-[#9F2E28]">Tu respuesta: {m.userAnswer} → <strong className="text-[#1F7A63]">{m.expectedAnswer}</strong></p>
                  <p className="text-[#5B6470]">{m.explanationEs}</p>
                </div>
                <button type="button" onClick={() => clearMistake(m.id)} className="text-[11px] font-bold text-[#1F7A63] cursor-pointer shrink-0">Entendido</button>
              </div>
            ))}
          </div>
        )}
      </section>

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

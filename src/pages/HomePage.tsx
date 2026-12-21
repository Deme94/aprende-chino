import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  Flame,
  AlertTriangle,
  AudioWaveform,
  BookOpen,
  Users,
  Award,
  BookMarked,
  Gamepad2,
  Star,
  Zap,
  Gift,
  CalendarCheck2,
  Circle,
  SkipForward,
  RotateCcw,
  PenTool,
} from 'lucide-react';
import { ALL_LESSONS, COURSES } from '../data/curriculum';
import { useProgress } from '../context/ProgressContext';
import { isLessonMastered } from '../store/progressStore';
import { buildDailyPlan } from '../utils/dailyPlan';
import { playFanfare } from '../utils/sfx';
import { clearResumeTarget, getLatestResumeTarget } from '../utils/sessionDraft';

export function HomePage() {
  const {
    state,
    todayXp,
    displayStreak,
    dueCardsCount,
    patchSettings,
    claimDailyBonus,
    toggleSkipTask,
    setDailyFocus,
    clearDailyTask,
    resetToday,
    startExtraSession,
    closeExtraSession,
  } = useProgress();
  const [selectedCourseId, setSelectedCourseId] = useState<string>(COURSES[0].id);
  const [draftVersion, setDraftVersion] = useState(0);

  const dailyPlan = useMemo(() => buildDailyPlan(state), [state]);
  const rawResumeTarget = useMemo(() => getLatestResumeTarget(), [state, draftVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const resumeTarget = useMemo(() => {
    if (!rawResumeTarget) return null;
    if (rawResumeTarget.kind === 'daily') {
      return dailyPlan.tasks.some((t) => t.to === rawResumeTarget.route && !t.completed && !t.skipped)
        ? rawResumeTarget
        : null;
    }
    if (rawResumeTarget.route.includes('daily=1')) {
      if (dailyPlan.allDone) return null;
      const isDone = (id: string) => dailyPlan.tasks.some((t) => t.id === id && t.completed);
      if (rawResumeTarget.route.startsWith('/lesson/') && isDone('lesson')) return null;
      if (rawResumeTarget.route.startsWith('/practice/') && isDone('practice')) return null;
    }
    return rawResumeTarget;
  }, [rawResumeTarget, dailyPlan.tasks, dailyPlan.allDone]);

  const nextLesson = useMemo(() => {
    return ALL_LESSONS.find((l) => !isLessonMastered(state.completedLessons[l.id])) ?? ALL_LESSONS[0];
  }, [state.completedLessons]);

  const totalLessons = ALL_LESSONS.length;
  const completedCount = ALL_LESSONS.filter((l) => isLessonMastered(state.completedLessons[l.id])).length;
  const overallPct = Math.round((completedCount / totalLessons) * 100);
  const dailyPct = Math.min(100, Math.round((todayXp / state.settings.dailyGoalXp) * 100));
  const mistakesCount = Object.keys(state.mistakes).length;
  const activeCourse = COURSES.find((c) => c.id === selectedCourseId) ?? COURSES[0];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E8E1D5] bg-gradient-to-br from-white via-[#FFF9F2] to-[#FCECE9]/70 p-6 sm:p-8 shadow-xs">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-bold text-[#9F2E28]">
              <Sparkles size={13} />
              <span>Chino Mandarín para hispanohablantes · zh-CN nativo</span>
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1E242B] sm:text-4xl leading-tight">
              ¡你好! Aprende chino real desde cero <span className="text-[#C83E37]">HSK0 → HSK3</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#5B6470] sm:text-base">
              Diseñado expresamente para hablantes de español: <strong>32 lecciones · 16 unidades · 480+ palabras en banco · 16 sesiones opcionales con tu profesora/pareja china · 36 exámenes</strong>, con audio neuronal nativo (Xiaoxiao &amp; Yunxi).
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to={dailyPlan.nextTask ? dailyPlan.nextTask.to : `/lesson/${nextLesson.id}`}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C83E37] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#9F2E28] active:scale-95"
              >
                <span>{completedCount === 0 ? 'Empezar HSK0' : 'Seguir aprendiendo'}</span>
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/exams"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#C9D7EB] bg-[#EBF0F7] px-5 text-sm font-bold text-[#2A3F63] hover:border-[#3B527B]"
              >
                <Award size={17} className="text-[#3B527B]" />
                <span>36 Exámenes</span>
              </Link>
              <Link
                to="/phonetics"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#E8E1D5] bg-white px-5 text-sm font-semibold text-[#1E242B] hover:border-[#C83E37]/50"
              >
                <AudioWaveform size={16} className="text-[#C83E37]" />
                <span>Tonos y Pinyin</span>
              </Link>
              <Link
                to="/hanzi"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#F2E0BC] bg-[#FDF5E6] px-5 text-sm font-bold text-[#7D5310] hover:border-[#D4942A]"
              >
                <PenTool size={16} className="text-[#D4942A]" />
                <span>Lab Hanzi</span>
              </Link>
              <Link
                to="/vocab"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#C6E4D4] bg-[#E6F4F0] px-5 text-sm font-semibold text-[#1F7A63] hover:border-[#1F7A63]"
              >
                <BookMarked size={16} />
                <span>480 palabras</span>
              </Link>
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl border border-[#E8E1D5] bg-white/90 p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#5B6470]">Meta diaria de XP</span>
              <span className="text-xs font-extrabold text-[#1F7A63]">
                {todayXp} / {state.settings.dailyGoalXp} XP
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EEE5]">
              <div className="h-full rounded-full bg-[#1F7A63] transition-all duration-500" style={{ width: `${dailyPct}%` }} />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="rounded-xl bg-[#FDF5E6] p-3 text-center">
                <Flame size={17} className="mx-auto text-[#D4942A]" />
                <div className="mt-1 text-lg font-extrabold text-[#1E242B]">{displayStreak}</div>
                <div className="text-[11px] font-medium text-[#7D5310]">Racha días</div>
              </div>
              <div className="rounded-xl bg-[#E6F4F0] p-3 text-center">
                <BookOpen size={17} className="mx-auto text-[#1F7A63]" />
                <div className="mt-1 text-lg font-extrabold text-[#1E242B]">
                  {completedCount}/{totalLessons}
                </div>
                <div className="text-[11px] font-medium text-[#1F7A63]">Lecciones ({overallPct}%)</div>
              </div>
              <Link to="/review" className="rounded-xl bg-[#FCECE9] p-3 text-center transition hover:ring-2 hover:ring-[#C83E37]/30">
                <Layers size={17} className="mx-auto text-[#C83E37]" />
                <div className="mt-1 text-lg font-extrabold text-[#1E242B]">{dueCardsCount}</div>
                <div className="text-[11px] font-medium text-[#9F2E28]">SRS hoy</div>
              </Link>
            </div>

            {mistakesCount > 0 && (
              <Link
                to="/progress?section=mistakes"
                className="mt-1 flex items-center justify-between rounded-xl border border-[#F2E0BC] bg-[#FDF5E6] px-3.5 py-2 text-xs font-semibold text-[#7D5310]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  <span>
                    {mistakesCount === 1
                      ? 'Tienes 1 error para repasar'
                      : `Tienes ${mistakesCount} errores para repasar`}
                  </span>
                </span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Autopilot Daily Study Plan */}
      <section className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarCheck2 size={18} className="text-[#C83E37]" />
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1E242B]">
                Plan de Hoy ({dailyPlan.currentLevel}) <span className="hanzi-font text-sm text-[#5B6470]">· 今日学习路线</span>
              </h2>
              <label className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#FCECE9] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9F2E28]">
                <span className="shrink-0">📍 Tema de hoy:</span>
                <select
                  aria-label="Cambiar tema del Plan de Hoy"
                  value={dailyPlan.nextLessonId}
                  onChange={(e) => setDailyFocus(e.target.value)}
                  className="max-w-[200px] sm:max-w-[260px] truncate bg-transparent text-[11px] font-extrabold text-[#9F2E28] focus:outline-none cursor-pointer"
                >
                  {COURSES.map((c) => (
                    <optgroup key={c.id} label={`${c.level} · ${c.titleEs}`}>
                      {c.units.flatMap((u) =>
                        u.lessons.map((l) => {
                          const done = isLessonMastered(state.completedLessons[l.id]);
                          return (
                            <option key={l.id} value={l.id} className="text-[#1E242B]">
                              {`${done ? '✓ ' : ''}${u.order}.${l.order} ${l.titleEs}`}
                            </option>
                          );
                        })
                      )}
                    </optgroup>
                  ))}
                </select>
              </label>
              {dailyPlan.isExtraSession && (
                <span className="rounded-full bg-[#E6F4F0] border border-[#B8DCCB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F7A63]">
                  {`🔥 Sesión extra #${dailyPlan.sessionNumber} (${dailyPlan.sessionsCompletedToday} hecha${dailyPlan.sessionsCompletedToday === 1 ? '' : 's'} hoy)`}
                </span>
              )}
              {dailyPlan.completedSessionsTotal > 0 && dailyPlan.allDone && (
                <span className="rounded-full bg-[#E6F4F0] border border-[#B8DCCB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F7A63]">
                  {`✓ ${dailyPlan.completedSessionsTotal} sesión${dailyPlan.completedSessionsTotal === 1 ? '' : 'es'} completada${dailyPlan.completedSessionsTotal === 1 ? '' : 's'} hoy`}
                </span>
              )}
            </div>
            <p className="text-xs text-[#5B6470]">
              Todo va guiado paso a paso y se guarda solo. La práctica con profesora china y cualquier tarea se pueden saltar libremente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF8F4] p-1">
              {([15, 30, 45] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => patchSettings({ dailyMinutes: m })}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    dailyPlan.minutes === m
                      ? 'bg-[#1E242B] text-white shadow-2xs'
                      : 'text-[#5B6470] hover:text-[#1E242B]'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patchSettings({ includeWriting: !state.settings.includeWriting })}
              className={`inline-flex h-9 items-center rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                state.settings.includeWriting
                  ? 'border-[#D4942A] bg-[#FDF5E6] text-[#7D5310]'
                  : 'border-[#E8E1D5] bg-white text-[#5B6470] hover:border-[#D4942A]'
              }`}
            >
              {state.settings.includeWriting ? 'Writing: Activado (ON)' : 'Writing: Opcional (OFF)'}
            </button>
            <div className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF8F4] p-0.5 text-[11px] font-bold">
              {(
                [
                  ['both', 'Pinyin + 汉字'],
                  ['pinyin', 'Solo Pinyin'],
                  ['hanzi', 'Solo 汉字'],
                ] as const
              ).map(([mode, label]) => {
                const activeMode =
                  state.settings.scriptMode ?? (state.settings.showPinyin ? 'both' : 'hanzi');
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => patchSettings({ scriptMode: mode, showPinyin: mode !== 'hanzi' })}
                    className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                      activeMode === mode
                        ? 'bg-[#C83E37] text-white'
                        : 'text-[#5B6470] hover:text-[#1E242B]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {dailyPlan.nextTask && (
              <Link
                to={dailyPlan.nextTask.to}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#C83E37] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#9F2E28]"
              >
                <span>
                  {dailyPlan.resolvedCount === 0
                    ? `Empezar plan (${dailyPlan.minutes}m)`
                    : `Seguir (${dailyPlan.resolvedCount + 1}/${dailyPlan.totalCount})`}
                </span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>

        {resumeTarget && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F2E0BC] bg-gradient-to-r from-[#FFF8EB] to-[#FDF5E6] px-4 py-3 animate-fade-in">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-extrabold text-[#7D5310]">💾 Tienes progreso sin terminar</p>
              <p className="text-xs text-[#9C6615] truncate">
                <strong>{resumeTarget.labelEs}</strong> · {resumeTarget.detailEs}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearResumeTarget(resumeTarget);
                  setDraftVersion((v) => v + 1);
                }}
                className="inline-flex h-9 items-center rounded-full border border-[#F2E0BC] bg-white px-3 text-xs font-bold text-[#9C6615] hover:border-[#D4942A] cursor-pointer"
              >
                Descartar
              </button>
              <Link
                to={resumeTarget.route}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#D4942A] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#9C6615]"
              >
                <span>Reanudar aquí</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#5B6470]">
              {dailyPlan.skippedCount > 0
                ? `Hechas ${dailyPlan.completedCount} · Saltadas ${dailyPlan.skippedCount} / ${dailyPlan.totalCount}`
                : `Progreso de hoy: ${dailyPlan.completedCount} / ${dailyPlan.totalCount} retos`}
            </span>
            <div className="flex items-center gap-2">
              {dailyPlan.isExtraSession && !dailyPlan.allDone && (
                <button
                  type="button"
                  onClick={closeExtraSession}
                  title="Cierra la sesión extra sin dejar nada pendiente; conservas todo tu progreso de hoy"
                  className="inline-flex items-center gap-1 rounded-full border border-[#B8DCCB] bg-[#E6F4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1F7A63] hover:bg-[#1F7A63] hover:text-white transition cursor-pointer"
                >
                  <CheckCircle2 size={11} />
                  <span>Dejarlo por hoy</span>
                </button>
              )}
              {dailyPlan.resolvedCount > 0 && (
                <button
                  type="button"
                  onClick={resetToday}
                  title="Reinicia solo las casillas de hoy y sincroniza con el temario (no borra lecciones ni XP)"
                  className="inline-flex items-center gap-1 rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#737C88] hover:border-[#C83E37]/40 hover:text-[#1E242B] cursor-pointer"
                >
                  <RotateCcw size={11} />
                  <span>Reiniciar hoy</span>
                </button>
              )}
              <span className="text-[#1F7A63]">{dailyPlan.percent}%</span>
            </div>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EEE5]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C83E37] via-[#D4942A] to-[#1F7A63] transition-all duration-500"
              style={{ width: `${dailyPlan.percent}%` }}
            />
          </div>
        </div>

        {dailyPlan.closedForToday ? (
          <div className="flex items-center gap-3 rounded-2xl border border-[#C6E4D4] bg-[#F5FBF8] px-4 py-4 text-xs sm:text-sm font-extrabold text-[#1F7A63]">
            <CheckCircle2 size={20} className="shrink-0" />
            <span>
              {`¡Plan de hoy completado! (${dailyPlan.completedSessionsTotal} sesión${dailyPlan.completedSessionsTotal === 1 ? '' : 'es'} terminada${dailyPlan.completedSessionsTotal === 1 ? '' : 's'} hoy · nada pendiente)`}
            </span>
          </div>
        ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {dailyPlan.tasks.map((task, idx) => (
            <div
              key={task.id}
              className={`group flex flex-col justify-between gap-2 rounded-2xl border p-3.5 transition ${
                task.completed
                  ? 'border-[#C6E4D4] bg-[#F5FBF8]'
                  : task.skipped
                    ? 'border-dashed border-[#D6CCBA] bg-[#FAF8F4]/70 opacity-80'
                    : dailyPlan.nextTask?.id === task.id
                      ? 'border-[#C83E37] bg-[#FFF8F6] shadow-2xs'
                      : 'border-[#E8E1D5] bg-[#FAF8F4] hover:border-[#C83E37]/40 hover:bg-white'
              }`}
            >
              <Link to={task.to} className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {task.completed ? (
                    <CheckCircle2 size={18} className="text-[#1F7A63]" />
                  ) : task.skipped ? (
                    <SkipForward size={18} className="text-[#8A929E]" />
                  ) : (
                    <Circle
                      size={18}
                      className={dailyPlan.nextTask?.id === task.id ? 'text-[#C83E37]' : 'text-[#C5BEB2]'}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold" style={{ backgroundColor: task.bg, color: task.color }}>
                      #{idx + 1} · {task.minutes} min
                    </span>
                    {task.completed && (
                      <span className="text-[10px] font-bold text-[#1F7A63]">Hecho ({task.countToday}x)</span>
                    )}
                    {task.skipped && <span className="text-[10px] font-bold text-[#8A929E]">Saltado hoy</span>}
                  </div>
                  <p className={`text-xs sm:text-sm font-extrabold truncate group-hover:text-[#9F2E28] ${task.skipped ? 'text-[#737C88] line-through' : 'text-[#1E242B]'}`}>
                    {task.titleEs}
                  </p>
                  <p className="text-[11px] text-[#5B6470] line-clamp-1">{task.subtitleEs}</p>
                </div>
              </Link>

              <div className="flex justify-end border-t border-black/5 pt-2">
                {task.completed ? (
                  <button
                    type="button"
                    onClick={() => clearDailyTask(task.id)}
                    title="Quita solo el check de hoy (no borra tu progreso del temario)"
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#737C88] hover:bg-white hover:text-[#1E242B] cursor-pointer"
                  >
                    <RotateCcw size={11} />
                    <span>Desmarcar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSkipTask(task.id)}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#737C88] hover:bg-white hover:text-[#1E242B] cursor-pointer"
                  >
                    {task.skipped ? (
                      <>
                        <RotateCcw size={11} />
                        <span>Restaurar</span>
                      </>
                    ) : (
                      <>
                        <SkipForward size={11} />
                        <span>Saltar hoy</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        )}

        <div className="space-y-3 rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6]/75 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#7D5310]">
              <Gift size={16} className="text-[#D4942A]" />
              <span>
                {dailyPlan.closedForToday
                  ? 'Sesión diaria cerrada sin tareas pendientes. Mañana seguimos 加油'
                  : dailyPlan.bonusClaimed
                    ? `¡Bono diario reclamado (+${dailyPlan.sessionBonusXp} XP)! Mañana seguimos 加油`
                    : dailyPlan.allDone
                      ? `¡Reto diario completado! Reclama tu bono de +${dailyPlan.sessionBonusXp} XP.`
                      : `Completa el plan (puedes saltar lo que no puedas hoy haciendo al menos 1 reto real) para +${dailyPlan.sessionBonusXp} XP.`}
              </span>
            </div>
            {dailyPlan.allDone && !dailyPlan.bonusClaimed && (
              <button
                type="button"
                onClick={() => {
                  claimDailyBonus();
                  playFanfare(state.settings.soundEffects !== false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#D4942A] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#9C6615] cursor-pointer"
              >
                <Sparkles size={14} />
                <span>{`Reclamar +${dailyPlan.sessionBonusXp} XP`}</span>
              </button>
            )}
          </div>

          {dailyPlan.allDone && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F2E0BC] pt-3">
              <span className="text-xs font-semibold text-[#7D5310]">
                ¿Con ganas de más? Empieza una sesión extra hoy (avanza al siguiente tema, opcional):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {([15, 30, 45] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => startExtraSession(m)}
                    className="inline-flex h-8 items-center rounded-full border border-[#1F7A63]/30 bg-white px-3.5 text-xs font-extrabold text-[#1F7A63] hover:bg-[#1F7A63] hover:text-white transition cursor-pointer"
                  >
                    {`+ ${m} min`}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Course Selector */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-[#1E242B]">Ruta de cursos · HSK 0 → HSK 3</h2>
            <p className="text-xs text-[#5B6470]">Todos los niveles están abiertos. Recomendado seguir el orden HSK0 → HSK3.</p>
          </div>
          <Link to="/games" className="inline-flex items-center gap-1 text-xs font-bold text-[#C83E37] hover:underline">
            <Gamepad2 size={14} /> Ir a juegos rápidos →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COURSES.map((course) => {
            const lessons = course.units.flatMap((u) => u.lessons);
            const done = lessons.filter((l) => isLessonMastered(state.completedLessons[l.id])).length;
            const pct = Math.round((done / lessons.length) * 100);
            const isSelected = course.id === activeCourse.id;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedCourseId(course.id)}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#1E242B] bg-white shadow-md ring-1 ring-[#1E242B]/10'
                    : 'border-[#E8E1D5] bg-white/80 hover:border-[#C83E37]/40 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={{ backgroundColor: course.badgeBg, color: course.accentColor }}>
                    {course.level}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5B6470]">{done}/{lessons.length}</span>
                </div>
                <h3 className="hanzi-font mt-3 text-base font-extrabold text-[#1E242B]">{course.titleZh}</h3>
                <p className="text-xs font-medium text-[#5B6470] line-clamp-1">{course.titleEs}</p>
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#F3EEE5]">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: course.accentColor }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Course Details */}
      <section
        className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 shadow-xs space-y-6"
        style={{ borderTopWidth: 4, borderTopColor: activeCourse.accentColor }}
      >
        <div className="space-y-1 border-b border-[#F3EEE5] pb-4">
          <div className="flex items-center gap-2">
            <span className="rounded-full px-3 py-0.5 text-xs font-extrabold" style={{ backgroundColor: activeCourse.badgeBg, color: activeCourse.accentColor }}>
              {activeCourse.level}
            </span>
            <span className="text-xs font-medium text-[#5B6470]">~{activeCourse.hoursEstimate} horas estimadas</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E242B]">
            {activeCourse.titleEs} <span className="hanzi-font text-[#5B6470]">· {activeCourse.titleZh}</span>
          </h2>
          <p className="text-sm text-[#5B6470]">{activeCourse.descriptionEs}</p>
        </div>

        <div className="space-y-6">
          {activeCourse.units.map((unit) => (
            <div key={unit.id} className="space-y-3">
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#5B6470]">
                  Unidad {unit.order} · {unit.titleEs} <span className="hanzi-font">({unit.titleZh})</span>
                </h3>
                <p className="text-xs text-[#737C88]">{unit.descriptionEs}</p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {unit.lessons.map((lesson) => {
                  const prog = state.completedLessons[lesson.id];
                  const mastered = isLessonMastered(prog);
                  const attemptedNotMastered = Boolean(prog) && !mastered;
                  const rounds = prog?.roundsCompleted ?? [];
                  const isNext = lesson.id === nextLesson.id && !mastered;
                  return (
                    <Link
                      key={lesson.id}
                      to={`/lesson/${lesson.id}`}
                      className={`group flex items-start justify-between gap-4 rounded-2xl border p-4 transition ${
                        mastered
                          ? 'border-[#C6E4D4] bg-[#F5FBF8] hover:border-[#1F7A63]'
                          : isNext || attemptedNotMastered
                            ? 'border-[#C83E37] bg-[#FFF8F6] shadow-xs hover:shadow-md'
                            : 'border-[#E8E1D5] bg-[#FAF8F4] hover:border-[#C83E37]/50 hover:bg-white'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#5B6470]">{unit.order}.{lesson.order}</span>
                          {mastered ? (
                            <span className="rounded-full bg-[#E6F4F0] border border-[#B8DCCB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F7A63]">
                              ✓ Dominada
                            </span>
                          ) : attemptedNotMastered ? (
                            <span className="rounded-full bg-[#FDF5E6] border border-[#F2E0BC] px-2 py-0.5 text-[10px] font-extrabold text-[#9C6615]">
                              En curso ({prog?.bestScore ?? 0}%)
                            </span>
                          ) : isNext ? (
                            <span className="rounded-full bg-[#C83E37] px-2 py-0.5 text-[10px] font-bold text-white">
                              Siguiente
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#F3EEE5] px-2 py-0.5 text-[10px] font-bold text-[#737C88]">
                              Pendiente
                            </span>
                          )}
                          {([1, 2, 3] as const).map((r) => (
                            <span
                              key={r}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                                rounds.includes(r)
                                  ? 'bg-[#1F7A63] text-white'
                                  : 'bg-[#F3EEE5] text-[#8A929E]'
                              }`}
                            >
                              R{r}
                            </span>
                          ))}
                          {prog && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[10px] font-bold text-[#9C6615] border border-[#F2E0BC]">
                              <Star size={10} className={mastered ? 'fill-[#D4942A] text-[#D4942A]' : 'text-[#D6CCBA]'} />
                              <span>{prog.bestScore}%</span>
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-bold text-[#1E242B] group-hover:text-[#9F2E28]">{lesson.titleEs}</h4>
                        <p className="hanzi-font text-xs font-semibold text-[#C83E37]">{lesson.titleZh} · {lesson.titlePinyin}</p>
                        <p className="text-xs text-[#6E7782] line-clamp-2">{lesson.summaryEs}</p>
                        <div className="flex items-center gap-3 pt-1 text-[11px] font-medium text-[#737C88]">
                          <span className="inline-flex items-center gap-1"><Clock size={12} /> {lesson.estimatedMinutes} min</span>
                          <span>{lesson.vocab.length} palabras</span>
                          <span>3 rondas</span>
                        </div>
                      </div>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#5B6470] border border-[#E8E1D5] group-hover:bg-[#C83E37] group-hover:text-white group-hover:border-[#C83E37]">
                        <ArrowRight size={16} />
                      </div>
                    </Link>
                  );
                })}
              </div>

              <Link
                to={`/tutor/${unit.id}`}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs transition ${
                  state.tutorSessions[unit.id]?.validated
                    ? 'border-[#C6E4D4] bg-[#E6F4F0]/70 text-[#1F7A63]'
                    : 'border-[#F2E0BC] bg-[#FDF5E6]/80 text-[#7D5310] hover:border-[#D4942A]'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-extrabold">
                  <Users size={15} />
                  <span>Opcional · Refuerzo con tu pareja/profesora china (10–15 min, guión en chino)</span>
                </span>
                <span className="inline-flex items-center gap-1 font-extrabold">
                  {state.tutorSessions[unit.id]?.validated ? 'Validado ✓' : 'Practicar juntos →'}
                </span>
              </Link>
            </div>
          ))}
        </div>

        {/* Certification Footer */}
        {(() => {
          const examRec = state.examResults[activeCourse.level];
          return (
            <div className="rounded-2xl border border-[#E8E1D5] bg-gradient-to-r from-[#FAF8F4] to-[#FFF6EC] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E242B]">
                  <Award size={16} className="text-[#D4942A]" />
                  <span>Certificación {activeCourse.level}</span>
                </div>
                <p className="text-xs text-[#5B6470]">
                  Examen oficial simulado:{' '}
                  <strong className={examRec?.passed ? 'text-[#1F7A63]' : 'text-[#9F2E28]'}>
                    {examRec ? (examRec.passed ? `Aprobado (${examRec.bestScore}%)` : `Mejor ${examRec.bestScore}%`) : 'Pendiente'}
                  </strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/practice/${activeCourse.level}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#C83E37] px-5 text-xs font-bold text-white"
                >
                  <Zap size={14} /> Práctica 15 preguntas
                </Link>
                <Link
                  to={`/exam/${activeCourse.level}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1E242B] px-5 text-xs font-bold text-white"
                >
                  <Award size={14} /> Examen {activeCourse.level}
                </Link>
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}

import { useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gift, Pause, SkipForward, Sparkles } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { getTodayKey } from '../store/progressStore';
import type { DailySkillKey } from '../types/curriculum';
import { buildDailyPlan } from '../utils/dailyPlan';
import { playFanfare } from '../utils/sfx';
import { clearDailyResume, saveDailyResume } from '../utils/sessionDraft';

function detectCurrentTaskId(
  pathname: string,
  skillParam: string | null,
  tabParam: string | null
): DailySkillKey | null {
  if (pathname.startsWith('/phonetics')) return 'listening';
  if (pathname.startsWith('/lesson/')) {
    if (tabParam === 'dialogue') return 'reading';
    if (tabParam === 'speaking') return 'speaking';
    return 'lesson';
  }
  if (pathname.startsWith('/exams')) {
    if (
      skillParam === 'listening' ||
      skillParam === 'speaking' ||
      skillParam === 'writing' ||
      skillParam === 'reading'
    ) {
      return skillParam;
    }
    return null;
  }
  if (pathname.startsWith('/review') || pathname.startsWith('/games')) return 'review';
  if (pathname.startsWith('/practice/')) return 'practice';
  return null;
}

export function DailySessionBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { state, claimDailyBonus, toggleSkipTask } = useProgress();

  const isDailyMode = searchParams.get('daily') === '1' && location.pathname !== '/';
  const dailyPlan = useMemo(() => buildDailyPlan(state), [state]);
  const currentTaskId = detectCurrentTaskId(
    location.pathname,
    searchParams.get('skill'),
    searchParams.get('tab')
  );
  const currentTask = currentTaskId ? dailyPlan.tasks.find((t) => t.id === currentTaskId) : undefined;

  useEffect(() => {
    if (!isDailyMode || !currentTaskId) return;
    if (dailyPlan.allDone && dailyPlan.bonusClaimed) {
      clearDailyResume();
      return;
    }
    saveDailyResume({
      date: getTodayKey(),
      route: `${location.pathname}${location.search}`,
      taskId: currentTaskId,
      labelEs: currentTask?.titleEs ?? 'Sesión diaria',
      updatedAt: Date.now(),
    });
  }, [
    isDailyMode,
    currentTaskId,
    currentTask?.titleEs,
    location.pathname,
    location.search,
    dailyPlan.allDone,
    dailyPlan.bonusClaimed,
  ]);

  if (!isDailyMode) return null;

  const currentStepDone = Boolean(currentTask?.completed);
  const currentStepSkipped = Boolean(currentTask?.skipped);
  const nextTask = dailyPlan.nextTask;
  const nextStepNumber = Math.min(dailyPlan.totalCount, dailyPlan.resolvedCount + 1);

  const handleSkipCurrent = () => {
    if (!currentTask) return;
    toggleSkipTask(currentTask.id);
    const remaining = dailyPlan.tasks.find(
      (t) => t.id !== currentTask.id && !t.completed && !t.skipped
    );
    navigate(remaining ? remaining.to : '/');
  };

  return (
    <div
      className={`mb-5 rounded-2xl border p-3.5 sm:px-4 sm:py-3 shadow-xs transition animate-fade-in ${
        dailyPlan.allDone
          ? 'border-[#C6E4D4] bg-gradient-to-r from-[#E6F4F0] via-[#F5FBF8] to-[#FDF5E6]'
          : currentStepDone
            ? 'border-[#B8DCCB] bg-[#E6F4F0]/95'
            : 'border-[#E8E1D5] bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 rounded-full bg-[#1E242B] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
            Hoy {dailyPlan.minutes}m{dailyPlan.isExtraSession ? ` · #${dailyPlan.sessionNumber}` : ''}
          </span>
          {dailyPlan.tasks.map((task, idx) => {
            const isActive = task.id === currentTaskId;
            return (
              <Link
                key={task.id}
                to={task.to}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                  isActive
                    ? task.completed
                      ? 'border-[#1F7A63] bg-[#1F7A63] text-white shadow-2xs'
                      : task.skipped
                        ? 'border-dashed border-[#C5BEB2] bg-[#F3EEE5] text-[#737C88] line-through'
                        : 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28] ring-1 ring-[#C83E37]/30'
                    : task.completed
                      ? 'border-[#C6E4D4] bg-[#F5FBF8] text-[#1F7A63] hover:border-[#1F7A63]'
                      : task.skipped
                        ? 'border-dashed border-[#D6CCBA] bg-[#FAF8F4] text-[#8A929E] line-through opacity-75 hover:opacity-100'
                        : 'border-[#E8E1D5] bg-[#FAF8F4] text-[#5B6470] hover:border-[#C83E37]/40'
                }`}
              >
                {task.completed ? (
                  <CheckCircle2 size={12} className="shrink-0" />
                ) : (
                  <span className="opacity-70">{idx + 1}</span>
                )}
                <span>{task.shortLabelEs}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dailyPlan.allDone && !dailyPlan.bonusClaimed ? (
            <button
              type="button"
              onClick={() => {
                claimDailyBonus();
                clearDailyResume();
                playFanfare(state.settings.soundEffects !== false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#D4942A] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#9C6615] cursor-pointer active:scale-95"
            >
              <Gift size={14} />
              <span>Reclamar +{dailyPlan.sessionBonusXp} XP</span>
            </button>
          ) : dailyPlan.allDone && dailyPlan.bonusClaimed ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1F7A63] px-3 py-1 text-xs font-extrabold text-white">
                <Sparkles size={12} /> ¡Plan diario listo!
              </span>
              <Link
                to="/"
                className="inline-flex h-8 items-center rounded-full border border-[#C6E4D4] bg-white px-3 text-xs font-bold text-[#1F7A63]"
              >
                Inicio
              </Link>
            </>
          ) : currentStepDone && nextTask ? (
            <Link
              to={nextTask.to}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1F7A63] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#175B4A]"
            >
              <span>
                Siguiente ({nextStepNumber}/{dailyPlan.totalCount}): {nextTask.shortLabelEs}
              </span>
              <ArrowRight size={14} />
            </Link>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden sm:inline text-[11px] font-semibold text-[#737C88]">
                Autoguardado · {dailyPlan.resolvedCount}/{dailyPlan.totalCount}
              </span>
              {currentTask && !currentStepDone && !currentStepSkipped && (
                <button
                  type="button"
                  onClick={handleSkipCurrent}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-3 text-[11px] font-bold text-[#5B6470] hover:border-[#D4942A] hover:text-[#7D5310] cursor-pointer"
                  title="¿No puedes hacer esto ahora? Sáltalo por hoy"
                >
                  <SkipForward size={12} />
                  <span>Saltar hoy</span>
                </button>
              )}
              <Link
                to="/"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-3 text-[11px] font-bold text-[#5B6470] hover:border-[#C83E37] hover:text-[#9F2E28]"
              >
                <Pause size={11} />
                <span>Pausar</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Shuffle, Sparkles } from 'lucide-react';
import type { HskLevel } from '../types/curriculum';
import { useProgress } from '../context/ProgressContext';
import { buildAdaptiveCoursePractice, getStudiedLessonsForPractice } from '../utils/exerciseGenerator';
import { buildDailyPlan } from '../utils/dailyPlan';
import { ExerciseRunner } from '../components/ExerciseRunner';

export function PracticePage() {
  const { level } = useParams<{ level: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isDailyMode = searchParams.get('daily') === '1';

  const safeLevel: HskLevel =
    level === 'HSK0' || level === 'HSK1' || level === 'HSK2' || level === 'HSK3' ? level : 'HSK0';

  const { state, awardXp, logSkillActivity } = useProgress();
  const [sessionNum, setSessionNum] = useState(1);
  const dailyPlan = useMemo(() => (isDailyMode ? buildDailyPlan(state) : null), [isDailyMode, state]);
  const dailyFocusLessonId =
    isDailyMode && dailyPlan?.currentLevel === safeLevel ? dailyPlan.nextLessonId : undefined;
  const studiedLessons = useMemo(
    () => getStudiedLessonsForPractice(safeLevel, state, dailyFocusLessonId),
    [safeLevel, state, dailyFocusLessonId]
  );
  const studiedVocab = useMemo(() => studiedLessons.flatMap((l) => l.vocab), [studiedLessons]);
  const exercises = useMemo(
    () => buildAdaptiveCoursePractice(safeLevel, state, 15, dailyFocusLessonId),
    [safeLevel, sessionNum, dailyFocusLessonId] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-semibold text-[#5B6470]">
          <ArrowLeft size={14} /> Cursos
        </Link>
        <button type="button" onClick={() => setSessionNum((n) => n + 1)} className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-bold cursor-pointer">
          <Shuffle size={14} /> Nueva tanda (15)
        </button>
      </div>

      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F0] px-3 py-0.5 text-[11px] font-bold text-[#1F7A63]">
          <Sparkles size={12} /> Práctica adaptativa inteligente
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold">{safeLevel} · Reto mixto #{sessionNum} (15 preguntas)</h1>
        <p className="text-xs text-[#5B6470]">Prioriza tus tarjetas SRS vencidas y mezcla audio, 6 opciones, dictado, orden de frase y speaking.</p>
        <p className="text-[11px] font-bold text-[#1F7A63]">
          Temario incluido: {studiedLessons.map((l) => l.titleEs).join(' · ')}
        </p>
      </div>

      <ExerciseRunner
        lessonId={`practice-${safeLevel}-${sessionNum}`}
        level={safeLevel}
        exercises={exercises}
        lessonVocab={studiedVocab}
        roundLabel={`${safeLevel} Mix #${sessionNum}`}
        requireMasteryScore={80}
        draftRoute={`/practice/${safeLevel}${isDailyMode ? '?daily=1' : ''}`}
        draftLabelEs={`${safeLevel} Práctica mixta`}
        dailyNextAction={
          isDailyMode && dailyPlan
            ? dailyPlan.nextTask && dailyPlan.nextTask.id !== 'practice'
              ? { label: `Siguiente reto: ${dailyPlan.nextTask.shortLabelEs}`, onClick: () => navigate(dailyPlan.nextTask!.to) }
              : { label: dailyPlan.allDone ? `🎉 Ir a reclamar +${dailyPlan.sessionBonusXp} XP` : 'Volver al plan', onClick: () => navigate('/') }
            : undefined
        }
        onComplete={(score) => {
          awardXp(score >= 80 ? 50 : 25);
          logSkillActivity('practice', 1);
        }}
        onNextRound={() => setSessionNum((n) => n + 1)}
        nextRoundLabel="Otra tanda de 15"
      />
    </div>
  );
}

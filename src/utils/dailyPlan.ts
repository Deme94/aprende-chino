import { ALL_LESSONS } from '../data/curriculum';
import {
  LISTENING_EXAMS,
  READING_EXAMS,
  SPEAKING_EXAMS,
  WRITING_EXAMS,
} from '../data/skillExams';
import { getTodayKey, isLessonMastered } from '../store/progressStore';
import type { DailySkillKey, HskLevel, ProgressState } from '../types/curriculum';
import { isCardDue } from './srs';

export interface DailyPlanTask {
  id: DailySkillKey;
  titleEs: string;
  shortLabelEs: string;
  subtitleEs: string;
  minutes: number;
  to: string;
  completed: boolean;
  skipped: boolean;
  countToday: number;
  color: string;
  bg: string;
}

export interface DailyPlanSummary {
  minutes: 15 | 30 | 45;
  currentLevel: HskLevel;
  nextLessonId: string;
  nextLessonTitleEs: string;
  nextLessonRound: 1 | 2 | 3;
  tasks: DailyPlanTask[];
  completedCount: number;
  skippedCount: number;
  resolvedCount: number;
  totalCount: number;
  percent: number;
  allDone: boolean;
  bonusClaimed: boolean;
  nextTask: DailyPlanTask | null;
  sessionsCompletedToday: number;
  completedSessionsTotal: number;
  sessionNumber: number;
  isExtraSession: boolean;
  closedForToday: boolean;
  sessionBonusXp: 60 | 40;
}

function getDayIndex(today: string): number {
  const parts = today.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86_400_000);
}

export function pickNextSkillExam<T extends { id: string; level: HskLevel; titleEs: string }>(
  exams: T[],
  level: HskLevel,
  results: ProgressState['skillExamResults'],
  today = getTodayKey()
): T {
  const byLevel = exams.filter((e) => e.level === level);
  const pool = byLevel.length > 0 ? byLevel : exams;
  const unpassed = pool.find((e) => !results?.[e.id]?.passed);
  if (unpassed) return unpassed;
  return pool[Math.abs(getDayIndex(today)) % pool.length];
}

function inferTodayFocusLesson(state: ProgressState, today: string) {
  let latestToday: (typeof ALL_LESSONS)[number] | undefined;
  let latestTodayTs = -Infinity;

  for (const lesson of ALL_LESSONS) {
    const prog = state.completedLessons[lesson.id];
    if (prog && typeof prog.completedAt === 'number' && getTodayKey(new Date(prog.completedAt)) === today) {
      if (prog.completedAt >= latestTodayTs) {
        latestTodayTs = prog.completedAt;
        latestToday = lesson;
      }
    }
  }
  if (latestToday) return latestToday;

  if ((state.dailyActivityByDate?.[today]?.lesson ?? 0) > 0) {
    let latestAny: (typeof ALL_LESSONS)[number] | undefined;
    let latestAnyTs = -Infinity;
    for (const lesson of ALL_LESSONS) {
      const prog = state.completedLessons[lesson.id];
      if (prog && typeof prog.completedAt === 'number' && prog.completedAt >= latestAnyTs) {
        latestAnyTs = prog.completedAt;
        latestAny = lesson;
      }
    }
    return latestAny;
  }

  return undefined;
}

export function buildDailyPlan(state: ProgressState, today = getTodayKey()): DailyPlanSummary {
  const minutes: 15 | 30 | 45 =
    state.settings.dailyMinutes === 15 ||
    state.settings.dailyMinutes === 30 ||
    state.settings.dailyMinutes === 45
      ? state.settings.dailyMinutes
      : 30;

  const nextUnmasteredLesson =
    ALL_LESSONS.find((l) => !isLessonMastered(state.completedLessons[l.id])) ??
    ALL_LESSONS[ALL_LESSONS.length - 1];

  const activity = state.dailyActivityByDate?.[today];
  const hasTodayLessonFlow = Boolean(
    activity &&
      ((activity.lesson ?? 0) > 0 ||
        (activity.speaking ?? 0) > 0 ||
        (activity.reading ?? 0) > 0 ||
        (activity.listening ?? 0) > 0)
  );
  const planLesson =
    (activity?.focusLessonId
      ? ALL_LESSONS.find((l) => l.id === activity.focusLessonId)
      : undefined) ??
    (hasTodayLessonFlow ? inferTodayFocusLesson(state, today) : undefined) ??
    nextUnmasteredLesson;

  const completedRounds = state.completedLessons[planLesson.id]?.roundsCompleted ?? [];
  const nextLessonRound: 1 | 2 | 3 =
    ([1, 2, 3] as const).find((r) => !completedRounds.includes(r)) ?? 1;

  const currentLevel: HskLevel = planLesson.level;
  const includeWriting = state.settings.includeWriting === true;
  const levelLessons = ALL_LESSONS.filter((l) => l.level === currentLevel);
  const planLessonIndexInLevel = levelLessons.findIndex((l) => l.id === planLesson.id);
  const isEarlyListening =
    currentLevel === 'HSK0' && planLessonIndexInLevel >= 0 && planLessonIndexInLevel < 2;
  const useLessonAnchoredSpeakingAndReading =
    planLessonIndexInLevel >= 0 && planLessonIndexInLevel < 6;

  const skippedSet = new Set<DailySkillKey>(activity?.skippedTasks ?? []);
  const dueCount = Object.values(state.srsCards).filter((c) => isCardDue(c)).length;

  const nextListening = pickNextSkillExam(LISTENING_EXAMS, currentLevel, state.skillExamResults, today);
  const nextSpeaking = pickNextSkillExam(SPEAKING_EXAMS, currentLevel, state.skillExamResults, today);
  const nextWriting = pickNextSkillExam(WRITING_EXAMS, currentLevel, state.skillExamResults, today);
  const nextReading = pickNextSkillExam(READING_EXAMS, currentLevel, state.skillExamResults, today);

  const lessonCount = activity?.lesson ?? 0;
  const listeningCount = activity?.listening ?? 0;
  const speakingCount = activity?.speaking ?? 0;
  const writingCount = activity?.writing ?? 0;
  const readingCount = activity?.reading ?? 0;
  const reviewCount = activity?.review ?? 0;
  const practiceCount = activity?.practice ?? 0;

  const taskPool: Record<DailySkillKey, DailyPlanTask> = {
    lesson: {
      id: 'lesson',
      titleEs: `Lección: ${planLesson.titleEs}`,
      shortLabelEs: 'Lección',
      subtitleEs:
        lessonCount > 0
          ? 'Completada hoy ✓ (puedes hacer otra ronda)'
          : isLessonMastered(state.completedLessons[planLesson.id])
            ? `Directo a Ronda ${nextLessonRound}/3 (${planLesson.level})`
            : `Vocabulario nuevo + Ronda ${nextLessonRound}/3 (${planLesson.level})`,
      minutes: 6,
      to: `/lesson/${planLesson.id}?round=${nextLessonRound}&daily=1`,
      completed: lessonCount > 0,
      skipped: lessonCount === 0 && skippedSet.has('lesson'),
      countToday: lessonCount,
      color: '#C83E37',
      bg: '#FCECE9',
    },
    listening: isEarlyListening
      ? {
          id: 'listening',
          titleEs: 'Oído y 4 Tonos (HSK0)',
          shortLabelEs: 'Oído',
          subtitleEs: 'Escucha los 4 tonos y haz 1 test de oído',
          minutes: 5,
          to: '/phonetics?daily=1',
          completed: listeningCount > 0,
          skipped: listeningCount === 0 && skippedSet.has('listening'),
          countToday: listeningCount,
          color: '#3B527B',
          bg: '#EBF0F7',
        }
      : {
          id: 'listening',
          titleEs: `Listening (${currentLevel})`,
          shortLabelEs: 'Listening',
          subtitleEs: `Examen directo: ${nextListening.titleEs}`,
          minutes: 5,
          to: `/exams?skill=listening&level=${currentLevel}&exam=${nextListening.id}&daily=1`,
          completed: listeningCount > 0,
          skipped: listeningCount === 0 && skippedSet.has('listening'),
          countToday: listeningCount,
          color: '#3B527B',
          bg: '#EBF0F7',
        },
    speaking: useLessonAnchoredSpeakingAndReading
      ? {
          id: 'speaking',
          titleEs: 'Speaking de tu lección',
          shortLabelEs: 'Speaking',
          subtitleEs: `Pronuncia frases de: ${planLesson.titleEs}`,
          minutes: 4,
          to: `/lesson/${planLesson.id}?tab=speaking&daily=1`,
          completed: speakingCount > 0,
          skipped: speakingCount === 0 && skippedSet.has('speaking'),
          countToday: speakingCount,
          color: '#1F7A63',
          bg: '#E6F4F0',
        }
      : {
          id: 'speaking',
          titleEs: `Speaking (${currentLevel})`,
          shortLabelEs: 'Speaking',
          subtitleEs: `Examen directo: ${nextSpeaking.titleEs}`,
          minutes: 4,
          to: `/exams?skill=speaking&level=${currentLevel}&exam=${nextSpeaking.id}&daily=1`,
          completed: speakingCount > 0,
          skipped: speakingCount === 0 && skippedSet.has('speaking'),
          countToday: speakingCount,
          color: '#1F7A63',
          bg: '#E6F4F0',
        },
    writing: {
      id: 'writing',
      titleEs: `Writing (${currentLevel})`,
      shortLabelEs: 'Writing',
      subtitleEs: `Con fichas Pinyin/Hanzi (opcional): ${nextWriting.titleEs}`,
      minutes: 8,
      to: `/exams?skill=writing&level=${currentLevel}&exam=${nextWriting.id}&daily=1`,
      completed: writingCount > 0,
      skipped: writingCount === 0 && skippedSet.has('writing'),
      countToday: writingCount,
      color: '#9C6615',
      bg: '#FDF5E6',
    },
    review: {
      id: 'review',
      titleEs: dueCount > 0 ? `Repaso SRS (${dueCount} pend.)` : 'Juego rápido',
      shortLabelEs: dueCount > 0 ? 'Repaso' : 'Juego',
      subtitleEs: dueCount > 0 ? 'Tarjetas con curva de olvido' : `Match Madness ${currentLevel}`,
      minutes: 7,
      to: dueCount > 0 ? '/review?daily=1' : `/games?game=match&level=${currentLevel}&daily=1`,
      completed: reviewCount > 0,
      skipped: reviewCount === 0 && skippedSet.has('review'),
      countToday: reviewCount,
      color: '#7C4D8B',
      bg: '#F4EEF7',
    },
    reading: useLessonAnchoredSpeakingAndReading
      ? {
          id: 'reading',
          titleEs: `Lectura guiada (${currentLevel})`,
          shortLabelEs: 'Reading',
          subtitleEs: `Diálogo con audio de: ${planLesson.titleEs}`,
          minutes: 6,
          to: `/lesson/${planLesson.id}?tab=dialogue&daily=1`,
          completed: readingCount > 0,
          skipped: readingCount === 0 && skippedSet.has('reading'),
          countToday: readingCount,
          color: '#1E607A',
          bg: '#E8F3F7',
        }
      : {
          id: 'reading',
          titleEs: `Reading (${currentLevel})`,
          shortLabelEs: 'Reading',
          subtitleEs: `Examen directo: ${nextReading.titleEs}`,
          minutes: 8,
          to: `/exams?skill=reading&level=${currentLevel}&exam=${nextReading.id}&daily=1`,
          completed: readingCount > 0,
          skipped: readingCount === 0 && skippedSet.has('reading'),
          countToday: readingCount,
          color: '#1E607A',
          bg: '#E8F3F7',
        },
    practice: {
      id: 'practice',
      titleEs: `Práctica mixta (${currentLevel})`,
      shortLabelEs: 'Práctica',
      subtitleEs: '15 preguntas adaptativas + SRS',
      minutes: 7,
      to: `/practice/${currentLevel}?daily=1`,
      completed: practiceCount > 0,
      skipped: practiceCount === 0 && skippedSet.has('practice'),
      countToday: practiceCount,
      color: '#9F2E28',
      bg: '#FCECE9',
    },
  };

  const orderedKeys: DailySkillKey[] =
    minutes === 15
      ? ['lesson', 'listening', 'speaking']
      : minutes === 30
        ? includeWriting
          ? ['lesson', 'listening', 'speaking', 'writing', 'review']
          : ['lesson', 'listening', 'speaking', 'review']
        : includeWriting
          ? ['lesson', 'listening', 'speaking', 'writing', 'review', 'reading', 'practice']
          : ['lesson', 'listening', 'speaking', 'review', 'reading', 'practice'];

  const tasks = orderedKeys.map((k) => taskPool[k]);
  const completedCount = tasks.filter((t) => t.completed).length;
  const skippedCount = tasks.filter((t) => t.skipped).length;
  const resolvedCount = completedCount + skippedCount;
  const totalCount = tasks.length;
  const sessionsCompletedToday = Math.max(0, activity?.sessionsCompletedToday ?? 0);
  const closedForToday = Boolean(activity?.closedForToday && sessionsCompletedToday > 0);
  const rawAllDone = totalCount > 0 && resolvedCount === totalCount && completedCount >= 1;
  const percent = closedForToday
    ? 100
    : totalCount > 0
      ? Math.round((resolvedCount / totalCount) * 100)
      : 0;
  const allDone = closedForToday || rawAllDone;
  const bonusClaimed = closedForToday || Boolean(activity?.bonusClaimed);
  const nextTask = closedForToday ? null : (tasks.find((t) => !t.completed && !t.skipped) ?? null);
  const completedSessionsTotal = closedForToday
    ? sessionsCompletedToday
    : rawAllDone
      ? sessionsCompletedToday + 1
      : sessionsCompletedToday;
  const sessionNumber = sessionsCompletedToday + 1;
  const isExtraSession = sessionsCompletedToday > 0 && !closedForToday;
  const sessionBonusXp: 60 | 40 = sessionsCompletedToday > 0 ? 40 : 60;

  return {
    minutes,
    currentLevel,
    nextLessonId: planLesson.id,
    nextLessonTitleEs: planLesson.titleEs,
    nextLessonRound,
    tasks,
    completedCount,
    skippedCount,
    resolvedCount,
    totalCount,
    percent,
    allDone,
    bonusClaimed,
    nextTask,
    sessionsCompletedToday,
    completedSessionsTotal,
    sessionNumber,
    isExtraSession,
    closedForToday,
    sessionBonusXp,
  };
}

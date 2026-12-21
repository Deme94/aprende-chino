import type {
  DailyActivityRecord,
  DailySkillKey,
  ExamSectionScores,
  HskLevel,
  LessonProgress,
  MistakeEntry,
  ProgressState,
  SkillExamSkill,
  TutorSessionRecord,
  UserSettings,
  VocabItem,
} from '../types/curriculum';
import { createSrsCard, reviewSrsCard, type SrsQuality } from '../utils/srs';

export const STORAGE_KEY = 'nihaoes_progress_v1';

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getTodayKey(dt);
}

export const DEFAULT_SETTINGS: UserSettings = {
  uiMode: 'full',
  showPinyin: true,
  scriptMode: 'both',
  includeWriting: false,
  speechRate: 1.0,
  preferredVoiceURI: '',
  dailyGoalXp: 60,
  dailyMinutes: 30,
  audioEngine: 'native',
  soundEffects: true,
};

export function createEmptyDailyActivity(): DailyActivityRecord {
  return {
    lesson: 0,
    listening: 0,
    speaking: 0,
    writing: 0,
    reading: 0,
    review: 0,
    practice: 0,
    skippedTasks: [],
  };
}

export function createInitialProgress(): ProgressState {
  return {
    version: 1,
    completedLessons: {},
    xp: 0,
    dailyXpByDate: {},
    dailyActivityByDate: {},
    streak: {
      current: 0,
      longest: 0,
      lastActiveDate: null,
    },
    srsCards: {},
    mistakes: {},
    starredVocabIds: [],
    examResults: {},
    skillExamResults: {},
    tutorSessions: {},
    gameHighScores: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = validateProgress(JSON.parse(raw));
    return parsed ?? createInitialProgress();
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function validateProgress(raw: unknown): ProgressState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) return null;
  if (typeof obj.xp !== 'number' || Number.isNaN(obj.xp)) return null;
  if (!obj.completedLessons || typeof obj.completedLessons !== 'object') return null;
  if (!obj.dailyXpByDate || typeof obj.dailyXpByDate !== 'object') return null;
  if (!obj.streak || typeof obj.streak !== 'object') return null;
  if (!obj.srsCards || typeof obj.srsCards !== 'object') return null;
  if (!obj.mistakes || typeof obj.mistakes !== 'object') return null;
  if (!obj.settings || typeof obj.settings !== 'object') return null;

  const s = obj.settings as Partial<UserSettings>;
  const settings: UserSettings = {
    uiMode: s.uiMode === 'pinyin' || s.uiMode === 'hanzi' || s.uiMode === 'full' ? s.uiMode : 'full',
    showPinyin: s.showPinyin !== false,
    scriptMode:
      s.scriptMode === 'both' || s.scriptMode === 'pinyin' || s.scriptMode === 'hanzi'
        ? s.scriptMode
        : s.showPinyin === false
          ? 'hanzi'
          : 'both',
    includeWriting: s.includeWriting === true,
    speechRate: s.speechRate === 0.7 ? 0.7 : 1.0,
    preferredVoiceURI: typeof s.preferredVoiceURI === 'string' ? s.preferredVoiceURI : '',
    dailyGoalXp: typeof s.dailyGoalXp === 'number' && s.dailyGoalXp > 0 ? s.dailyGoalXp : 60,
    dailyMinutes: s.dailyMinutes === 15 || s.dailyMinutes === 30 || s.dailyMinutes === 45 ? s.dailyMinutes : 30,
    audioEngine: s.audioEngine === 'browser' ? 'browser' : 'native',
    soundEffects: s.soundEffects !== false,
  };

  const completedLessons = obj.completedLessons as ProgressState['completedLessons'];
  const starredVocabIds = Array.isArray(obj.starredVocabIds)
    ? obj.starredVocabIds.filter((x): x is string => typeof x === 'string')
    : [];
  const rawSrsCards = obj.srsCards as ProgressState['srsCards'];
  const hasCompletedLessons = Object.keys(completedLessons).length > 0;
  const srsCards: ProgressState['srsCards'] = hasCompletedLessons
    ? (() => {
        const starredSet = new Set(starredVocabIds);
        const filtered: ProgressState['srsCards'] = {};
        for (const [id, card] of Object.entries(rawSrsCards)) {
          if (
            card &&
            (Boolean(completedLessons[card.lessonId]) || card.starred || starredSet.has(id))
          ) {
            filtered[id] = card;
          }
        }
        return filtered;
      })()
    : rawSrsCards;

  return {
    version: 1,
    completedLessons,
    xp: Math.max(0, Math.round(obj.xp)),
    dailyXpByDate: obj.dailyXpByDate as ProgressState['dailyXpByDate'],
    dailyActivityByDate:
      obj.dailyActivityByDate && typeof obj.dailyActivityByDate === 'object'
        ? (obj.dailyActivityByDate as ProgressState['dailyActivityByDate'])
        : {},
    streak: obj.streak as ProgressState['streak'],
    srsCards,
    mistakes: obj.mistakes as ProgressState['mistakes'],
    starredVocabIds,
    examResults:
      obj.examResults && typeof obj.examResults === 'object'
        ? (obj.examResults as ProgressState['examResults'])
        : {},
    skillExamResults:
      obj.skillExamResults && typeof obj.skillExamResults === 'object'
        ? (obj.skillExamResults as ProgressState['skillExamResults'])
        : {},
    tutorSessions:
      obj.tutorSessions && typeof obj.tutorSessions === 'object'
        ? (obj.tutorSessions as ProgressState['tutorSessions'])
        : {},
    gameHighScores:
      obj.gameHighScores && typeof obj.gameHighScores === 'object'
        ? (obj.gameHighScores as Record<string, number>)
        : {},
    settings,
  };
}

export function addXp(state: ProgressState, amount: number, today = getTodayKey()): ProgressState {
  if (amount <= 0) return state;
  const yesterday = getYesterdayKey(today);
  let { current, longest, lastActiveDate } = state.streak;

  if (lastActiveDate === today) {
    // unchanged
  } else if (lastActiveDate === yesterday) {
    current += 1;
    lastActiveDate = today;
  } else {
    current = 1;
    lastActiveDate = today;
  }

  longest = Math.max(longest, current);

  return {
    ...state,
    xp: state.xp + amount,
    dailyXpByDate: {
      ...state.dailyXpByDate,
      [today]: (state.dailyXpByDate[today] ?? 0) + amount,
    },
    streak: { current, longest, lastActiveDate },
  };
}

export function logDailyActivity(
  state: ProgressState,
  skill: DailySkillKey,
  amount = 1,
  today = getTodayKey()
): ProgressState {
  if (amount <= 0) return state;
  const map = state.dailyActivityByDate ?? {};
  const existing = map[today] ?? createEmptyDailyActivity();
  const nextSkipped = (existing.skippedTasks ?? []).filter((k) => k !== skill);
  return {
    ...state,
    dailyActivityByDate: {
      ...map,
      [today]: {
        ...createEmptyDailyActivity(),
        ...existing,
        [skill]: (existing[skill] ?? 0) + amount,
        skippedTasks: nextSkipped,
      },
    },
  };
}

export function toggleSkipDailyTask(
  state: ProgressState,
  skill: DailySkillKey,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate ?? {};
  const existing = map[today] ?? createEmptyDailyActivity();
  const currentSkipped = existing.skippedTasks ?? [];
  const nextSkipped = currentSkipped.includes(skill)
    ? currentSkipped.filter((k) => k !== skill)
    : [...currentSkipped, skill];
  return {
    ...state,
    dailyActivityByDate: {
      ...map,
      [today]: {
        ...createEmptyDailyActivity(),
        ...existing,
        skippedTasks: nextSkipped,
      },
    },
  };
}

export function setDailyFocusLesson(
  state: ProgressState,
  lessonId: string,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate ?? {};
  const existing = map[today] ?? createEmptyDailyActivity();
  const prog = state.completedLessons[lessonId];
  const completedToday = Boolean(
    prog && typeof prog.completedAt === 'number' && getTodayKey(new Date(prog.completedAt)) === today
  );
  const nextLessonCount =
    existing.focusLessonId === lessonId
      ? (existing.lesson ?? 0)
      : completedToday
        ? Math.max(existing.lesson ?? 0, 1)
        : 0;
  const currentSkipped = existing.skippedTasks ?? [];
  const nextSkipped =
    nextLessonCount > 0 ? currentSkipped.filter((k) => k !== 'lesson') : currentSkipped;

  return {
    ...state,
    dailyActivityByDate: {
      ...map,
      [today]: {
        ...createEmptyDailyActivity(),
        ...existing,
        focusLessonId: lessonId,
        lesson: nextLessonCount,
        skippedTasks: nextSkipped,
      },
    },
  };
}

export function resetDailyTask(
  state: ProgressState,
  skill: DailySkillKey,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate;
  if (!map?.[today]) return state;
  const existing = map[today];
  const nextSkipped = (existing.skippedTasks ?? []).filter((k) => k !== skill);
  return {
    ...state,
    dailyActivityByDate: {
      ...map,
      [today]: {
        ...createEmptyDailyActivity(),
        ...existing,
        [skill]: 0,
        skippedTasks: nextSkipped,
      },
    },
  };
}

export function resetTodayPlan(
  state: ProgressState,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate;
  if (!map?.[today]) return state;
  const completedCount = map[today].sessionsCompletedToday ?? 0;
  if (completedCount > 0) {
    return {
      ...state,
      dailyActivityByDate: {
        ...map,
        [today]: {
          ...createEmptyDailyActivity(),
          sessionsCompletedToday: completedCount,
          closedForToday: false,
        },
      },
    };
  }
  const nextMap = { ...map };
  delete nextMap[today];
  return {
    ...state,
    dailyActivityByDate: nextMap,
  };
}

export function claimDailyPlanBonus(
  state: ProgressState,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate ?? {};
  const existing = map[today] ?? createEmptyDailyActivity();
  if (existing.bonusClaimed) return state;
  const bonusXp = (existing.sessionsCompletedToday ?? 0) > 0 ? 40 : 60;
  const withXp = addXp(state, bonusXp, today);
  const nextMap = withXp.dailyActivityByDate ?? {};
  const nextExisting = nextMap[today] ?? createEmptyDailyActivity();
  return {
    ...withXp,
    dailyActivityByDate: {
      ...nextMap,
      [today]: {
        ...createEmptyDailyActivity(),
        ...nextExisting,
        bonusClaimed: true,
      },
    },
  };
}

export function startExtraDailySession(
  state: ProgressState,
  minutes: 15 | 30 | 45,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate ?? {};
  const existing = map[today] ?? createEmptyDailyActivity();
  const hasRealActivity =
    (existing.lesson ?? 0) +
      (existing.listening ?? 0) +
      (existing.speaking ?? 0) +
      (existing.writing ?? 0) +
      (existing.reading ?? 0) +
      (existing.review ?? 0) +
      (existing.practice ?? 0) >
    0;
  const base =
    !existing.closedForToday && !existing.bonusClaimed && hasRealActivity
      ? claimDailyPlanBonus(state, today)
      : state;
  const baseMap = base.dailyActivityByDate ?? {};
  const nextSessionsCompleted = existing.closedForToday
    ? (existing.sessionsCompletedToday ?? 0)
    : (existing.sessionsCompletedToday ?? 0) + 1;

  return {
    ...base,
    settings: {
      ...base.settings,
      dailyMinutes: minutes,
    },
    dailyActivityByDate: {
      ...baseMap,
      [today]: {
        ...createEmptyDailyActivity(),
        sessionsCompletedToday: nextSessionsCompleted,
        closedForToday: false,
      },
    },
  };
}

export function closeExtraDailySession(
  state: ProgressState,
  today = getTodayKey()
): ProgressState {
  const map = state.dailyActivityByDate;
  const existing = map?.[today];
  if (!existing || (existing.sessionsCompletedToday ?? 0) <= 0) return state;
  return {
    ...state,
    dailyActivityByDate: {
      ...map,
      [today]: {
        ...createEmptyDailyActivity(),
        ...existing,
        closedForToday: true,
        bonusClaimed: true,
      },
    },
  };
}

export function isLessonMastered(prog?: LessonProgress): boolean {
  if (!prog) return false;
  return (prog.masteryLevel ?? (prog.bestScore >= 80 ? 1 : 0)) >= 1;
}

export function recordLessonRoundCompletion(
  state: ProgressState,
  lessonId: string,
  round: 1 | 2 | 3,
  firstTryScore: number,
  xpReward: number,
  now = Date.now(),
  today = getTodayKey()
): ProgressState {
  const prev = state.completedLessons[lessonId];
  const prevRounds = Array.isArray(prev?.roundsCompleted) ? prev.roundsCompleted : [];
  const passed = firstTryScore >= 80;
  const nextRounds = passed
    ? Array.from(new Set([...prevRounds, round])).sort((a, b) => a - b)
    : prevRounds;
  const prevMastery = prev?.masteryLevel ?? 0;
  const computedMastery = Math.min(3, Math.max(prevMastery, nextRounds.length)) as 0 | 1 | 2 | 3;

  const updated = logDailyActivity(addXp(state, xpReward, today), 'lesson', 1, today);
  const actMap = updated.dailyActivityByDate ?? {};
  const todayAct = actMap[today] ?? createEmptyDailyActivity();
  const focusLessonId = todayAct.focusLessonId ?? lessonId;

  return {
    ...updated,
    dailyActivityByDate: {
      ...actMap,
      [today]: {
        ...createEmptyDailyActivity(),
        ...todayAct,
        focusLessonId,
      },
    },
    completedLessons: {
      ...updated.completedLessons,
      [lessonId]: {
        lessonId,
        completedAt: now,
        bestScore: prev ? Math.max(prev.bestScore, firstTryScore) : firstTryScore,
        attempts: prev ? prev.attempts + 1 : 1,
        roundsCompleted: nextRounds,
        masteryLevel: computedMastery,
      },
    },
  };
}

export function recordGameScore(
  state: ProgressState,
  gameId: string,
  score: number,
  xpReward: number,
  today = getTodayKey()
): ProgressState {
  const prevBest = state.gameHighScores?.[gameId] ?? 0;
  const withXp = logDailyActivity(addXp(state, xpReward, today), 'review', 1, today);
  return {
    ...withXp,
    gameHighScores: {
      ...(withXp.gameHighScores ?? {}),
      [gameId]: Math.max(prevBest, score),
    },
  };
}

export function upsertSrsCardsFromLesson(
  state: ProgressState,
  vocab: VocabItem[],
  lessonId: string,
  level: HskLevel,
  now = Date.now()
): ProgressState {
  const nextCards = { ...state.srsCards };
  let changed = false;
  for (const item of vocab) {
    if (!nextCards[item.id]) {
      nextCards[item.id] = createSrsCard(
        item,
        lessonId,
        level,
        now,
        state.starredVocabIds.includes(item.id)
      );
      changed = true;
    }
  }
  return changed ? { ...state, srsCards: nextCards } : state;
}

export function applySrsReview(
  state: ProgressState,
  cardId: string,
  quality: SrsQuality,
  now = Date.now(),
  today = getTodayKey()
): ProgressState {
  const card = state.srsCards[cardId];
  if (!card) return state;
  const updatedCard = reviewSrsCard(card, quality, now);
  const xpGain = quality >= 3 ? 5 : 2;
  const withXp = logDailyActivity(addXp(state, xpGain, today), 'review', 1, today);
  return {
    ...withXp,
    srsCards: {
      ...withXp.srsCards,
      [cardId]: updatedCard,
    },
  };
}

export function toggleStarVocab(
  state: ProgressState,
  vocab: VocabItem,
  lessonId: string,
  level: HskLevel,
  now = Date.now()
): ProgressState {
  const exists = state.starredVocabIds.includes(vocab.id);
  const nextStarred = exists
    ? state.starredVocabIds.filter((id) => id !== vocab.id)
    : [...state.starredVocabIds, vocab.id];
  const nextCards = { ...state.srsCards };
  if (nextCards[vocab.id]) {
    nextCards[vocab.id] = {
      ...nextCards[vocab.id],
      starred: !exists,
      dueAt: !exists ? now : nextCards[vocab.id].dueAt,
    };
  } else if (!exists) {
    nextCards[vocab.id] = createSrsCard(vocab, lessonId, level, now, true);
  }
  return { ...state, starredVocabIds: nextStarred, srsCards: nextCards };
}

export function recordMistake(
  state: ProgressState,
  entry: Omit<MistakeEntry, 'id' | 'count' | 'lastSeenAt'>,
  now = Date.now()
): ProgressState {
  const id = `${entry.lessonId}::${entry.exerciseId}`;
  const prev = state.mistakes[id];
  return {
    ...state,
    mistakes: {
      ...state.mistakes,
      [id]: {
        ...entry,
        id,
        count: prev ? prev.count + 1 : 1,
        lastSeenAt: now,
      },
    },
  };
}

export function resolveMistake(state: ProgressState, mistakeId: string): ProgressState {
  if (!state.mistakes[mistakeId]) return state;
  const next = { ...state.mistakes };
  delete next[mistakeId];
  return { ...state, mistakes: next };
}

export function resolveMistakesForExercise(
  state: ProgressState,
  exerciseId: string
): ProgressState {
  let changed = false;
  const next: ProgressState['mistakes'] = {};
  for (const [id, entry] of Object.entries(state.mistakes)) {
    if (entry.exerciseId === exerciseId) {
      changed = true;
    } else {
      next[id] = entry;
    }
  }
  return changed ? { ...state, mistakes: next } : state;
}

export function clearAllMistakes(state: ProgressState): ProgressState {
  if (Object.keys(state.mistakes).length === 0) return state;
  return { ...state, mistakes: {} };
}

export function recordExamResult(
  state: ProgressState,
  level: HskLevel,
  result: { score: number; passed: boolean; sectionScores: ExamSectionScores },
  now = Date.now(),
  today = getTodayKey()
): ProgressState {
  const prev = state.examResults[level];
  const xpReward = result.passed ? 100 : 35;
  let withXp = addXp(state, xpReward, today);
  withXp = logDailyActivity(withXp, 'reading', 1, today);
  withXp = logDailyActivity(withXp, 'listening', 1, today);
  withXp = logDailyActivity(withXp, 'writing', 1, today);
  return {
    ...withXp,
    examResults: {
      ...withXp.examResults,
      [level]: {
        level,
        bestScore: prev ? Math.max(prev.bestScore, result.score) : result.score,
        lastScore: result.score,
        passed: Boolean(prev?.passed || result.passed),
        attempts: prev ? prev.attempts + 1 : 1,
        lastAttemptAt: now,
        sectionScores: result.sectionScores,
      },
    },
  };
}

export function recordSkillExamResult(
  state: ProgressState,
  record: { examId: string; skill: SkillExamSkill; level: HskLevel; score: number; passed: boolean },
  xpReward: number,
  now = Date.now(),
  today = getTodayKey()
): ProgressState {
  const prevMap = state.skillExamResults ?? {};
  const prev = prevMap[record.examId];
  const withXp = logDailyActivity(addXp(state, xpReward, today), record.skill, 1, today);
  return {
    ...withXp,
    skillExamResults: {
      ...prevMap,
      [record.examId]: {
        examId: record.examId,
        skill: record.skill,
        level: record.level,
        bestScore: prev ? Math.max(prev.bestScore, record.score) : record.score,
        passed: Boolean(prev?.passed || record.passed),
        attempts: prev ? prev.attempts + 1 : 1,
        lastAttemptAt: now,
      },
    },
  };
}

export function saveTutorSession(
  state: ProgressState,
  record: {
    unitId: string;
    checkedCriteria: Record<string, boolean>;
    teacherNote: string;
    validated: boolean;
  },
  now = Date.now(),
  today = getTodayKey()
): ProgressState {
  const prev = state.tutorSessions[record.unitId];
  const isNewValidation = record.validated && !prev?.validated;
  let withXp = record.validated ? addXp(state, isNewValidation ? 50 : 15, today) : state;
  if (record.validated) {
    withXp = logDailyActivity(withXp, 'speaking', 1, today);
    withXp = logDailyActivity(withXp, 'practice', 1, today);
  }
  const nextEntry: TutorSessionRecord = {
    unitId: record.unitId,
    checkedCriteria: record.checkedCriteria,
    teacherNote: record.teacherNote,
    validated: Boolean(prev?.validated || record.validated),
    sessionsCount: (prev?.sessionsCount ?? 0) + (record.validated ? 1 : 0),
    lastPracticedAt: now,
  };
  return {
    ...withXp,
    tutorSessions: {
      ...withXp.tutorSessions,
      [record.unitId]: nextEntry,
    },
  };
}

export function updateSettings(state: ProgressState, patch: Partial<UserSettings>): ProgressState {
  return {
    ...state,
    settings: { ...state.settings, ...patch },
  };
}

export function exportProgressJson(state: ProgressState): string {
  return JSON.stringify(state, null, 2);
}

export function importProgressJson(jsonText: string): {
  state: ProgressState | null;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(jsonText);
    const validated = validateProgress(parsed);
    if (!validated) {
      return { state: null, error: 'El archivo no tiene el formato válido de NihaoES.' };
    }
    return { state: validated, error: null };
  } catch {
    return { state: null, error: 'JSON inválido. Comprueba el archivo exportado.' };
  }
}

export function getDisplayStreak(state: ProgressState, today = getTodayKey()): number {
  const last = state.streak.lastActiveDate;
  if (!last) return 0;
  if (last === today || last === getYesterdayKey(today)) return state.streak.current;
  return 0;
}

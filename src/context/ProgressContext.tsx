import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  DailySkillKey,
  ExamSectionScores,
  HskLevel,
  MistakeEntry,
  ProgressState,
  SkillExamSkill,
  UserSettings,
  VocabItem,
} from '../types/curriculum';
import {
  addXp,
  applySrsReview,
  claimDailyPlanBonus,
  clearAllMistakes,
  closeExtraDailySession,
  createInitialProgress,
  exportProgressJson,
  getDisplayStreak,
  getTodayKey,
  importProgressJson,
  loadProgress,
  logDailyActivity,
  recordExamResult,
  recordGameScore,
  recordLessonRoundCompletion,
  recordMistake,
  recordSkillExamResult,
  resetDailyTask,
  resetTodayPlan,
  resolveMistake,
  resolveMistakesForExercise,
  saveProgress,
  saveTutorSession,
  setDailyFocusLesson,
  startExtraDailySession,
  toggleSkipDailyTask,
  toggleStarVocab,
  updateSettings,
  upsertSrsCardsFromLesson,
} from '../store/progressStore';
import { isCardDue, type SrsQuality } from '../utils/srs';
import { clearDailyDrafts, clearDailyResume } from '../utils/sessionDraft';

interface ProgressContextValue {
  state: ProgressState;
  todayXp: number;
  displayStreak: number;
  dueCardsCount: number;
  completeLessonRound: (
    lessonId: string,
    round: 1 | 2 | 3,
    firstTryScore: number,
    vocab: VocabItem[],
    level: HskLevel
  ) => number;
  submitGameScore: (gameId: string, score: number, xpReward?: number) => void;
  awardXp: (amount: number) => void;
  seedLessonVocab: (vocab: VocabItem[], lessonId: string, level: HskLevel) => void;
  reviewCard: (cardId: string, quality: SrsQuality) => void;
  toggleStar: (vocab: VocabItem, lessonId: string, level: HskLevel) => void;
  addMistake: (entry: Omit<MistakeEntry, 'id' | 'count' | 'lastSeenAt'>) => void;
  clearMistake: (mistakeId: string) => void;
  resolveExerciseMistake: (exerciseId: string) => void;
  clearMistakesAll: () => void;
  submitExamResult: (
    level: HskLevel,
    result: { score: number; passed: boolean; sectionScores: ExamSectionScores }
  ) => number;
  submitSkillExam: (record: {
    examId: string;
    skill: SkillExamSkill;
    level: HskLevel;
    score: number;
    passed: boolean;
  }) => number;
  logSkillActivity: (skill: DailySkillKey, amount?: number) => void;
  toggleSkipTask: (skill: DailySkillKey) => void;
  setDailyFocus: (lessonId: string) => void;
  clearDailyTask: (skill: DailySkillKey) => void;
  resetToday: () => void;
  startExtraSession: (minutes: 15 | 30 | 45) => void;
  closeExtraSession: () => void;
  claimDailyBonus: () => void;
  saveTutorValidation: (record: {
    unitId: string;
    checkedCriteria: Record<string, boolean>;
    teacherNote: string;
    validated: boolean;
  }) => void;
  patchSettings: (patch: Partial<UserSettings>) => void;
  getExportJson: () => string;
  importJson: (text: string) => { ok: boolean; error: string | null };
  resetAll: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProgressState>(() => loadProgress());

  useEffect(() => {
    saveProgress(state);
  }, [state]);

  const completeLessonRound = useCallback(
    (
      lessonId: string,
      round: 1 | 2 | 3,
      firstTryScore: number,
      vocab: VocabItem[],
      level: HskLevel
    ) => {
      const xpReward =
        firstTryScore >= 90 ? 45 : firstTryScore >= 80 ? 35 : firstTryScore >= 50 ? 20 : 12;
      setState((prev) => {
        const withRound = recordLessonRoundCompletion(prev, lessonId, round, firstTryScore, xpReward);
        return upsertSrsCardsFromLesson(withRound, vocab, lessonId, level);
      });
      return xpReward;
    },
    []
  );

  const submitGameScore = useCallback((gameId: string, score: number, xpReward = 20) => {
    setState((prev) => recordGameScore(prev, gameId, score, xpReward));
  }, []);

  const awardXp = useCallback((amount: number) => {
    setState((prev) => addXp(prev, amount));
  }, []);

  const seedLessonVocab = useCallback((vocab: VocabItem[], lessonId: string, level: HskLevel) => {
    setState((prev) => upsertSrsCardsFromLesson(prev, vocab, lessonId, level));
  }, []);

  const reviewCard = useCallback((cardId: string, quality: SrsQuality) => {
    setState((prev) => applySrsReview(prev, cardId, quality));
  }, []);

  const toggleStar = useCallback((vocab: VocabItem, lessonId: string, level: HskLevel) => {
    setState((prev) => toggleStarVocab(prev, vocab, lessonId, level));
  }, []);

  const addMistake = useCallback((entry: Omit<MistakeEntry, 'id' | 'count' | 'lastSeenAt'>) => {
    setState((prev) => recordMistake(prev, entry));
  }, []);

  const clearMistake = useCallback((mistakeId: string) => {
    setState((prev) => resolveMistake(prev, mistakeId));
  }, []);

  const resolveExerciseMistake = useCallback((exerciseId: string) => {
    setState((prev) => resolveMistakesForExercise(prev, exerciseId));
  }, []);

  const clearMistakesAll = useCallback(() => {
    setState((prev) => clearAllMistakes(prev));
  }, []);

  const submitExamResult = useCallback(
    (
      level: HskLevel,
      result: { score: number; passed: boolean; sectionScores: ExamSectionScores }
    ) => {
      const xpReward = result.passed ? 100 : 35;
      setState((prev) => recordExamResult(prev, level, result));
      return xpReward;
    },
    []
  );

  const submitSkillExam = useCallback(
    (record: {
      examId: string;
      skill: SkillExamSkill;
      level: HskLevel;
      score: number;
      passed: boolean;
    }) => {
      const xpReward = record.passed ? 40 : 15;
      setState((prev) => recordSkillExamResult(prev, record, xpReward));
      return xpReward;
    },
    []
  );

  const logSkillActivity = useCallback((skill: DailySkillKey, amount = 1) => {
    setState((prev) => logDailyActivity(prev, skill, amount));
  }, []);

  const toggleSkipTask = useCallback((skill: DailySkillKey) => {
    setState((prev) => toggleSkipDailyTask(prev, skill));
  }, []);

  const setDailyFocus = useCallback((lessonId: string) => {
    clearDailyResume();
    setState((prev) => setDailyFocusLesson(prev, lessonId));
  }, []);

  const clearDailyTask = useCallback((skill: DailySkillKey) => {
    clearDailyResume();
    setState((prev) => resetDailyTask(prev, skill));
  }, []);

  const resetToday = useCallback(() => {
    clearDailyDrafts();
    setState((prev) => resetTodayPlan(prev));
  }, []);

  const startExtraSession = useCallback((minutes: 15 | 30 | 45) => {
    clearDailyDrafts();
    setState((prev) => startExtraDailySession(prev, minutes));
  }, []);

  const closeExtraSession = useCallback(() => {
    clearDailyDrafts();
    setState((prev) => closeExtraDailySession(prev));
  }, []);

  const claimDailyBonus = useCallback(() => {
    clearDailyDrafts();
    setState((prev) => claimDailyPlanBonus(prev));
  }, []);

  const saveTutorValidation = useCallback(
    (record: {
      unitId: string;
      checkedCriteria: Record<string, boolean>;
      teacherNote: string;
      validated: boolean;
    }) => {
      setState((prev) => saveTutorSession(prev, record));
    },
    []
  );

  const patchSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => updateSettings(prev, patch));
  }, []);

  const getExportJson = useCallback(() => exportProgressJson(state), [state]);

  const importJson = useCallback((text: string) => {
    const res = importProgressJson(text);
    if (res.state) {
      setState(res.state);
      return { ok: true, error: null };
    }
    return { ok: false, error: res.error };
  }, []);

  const resetAll = useCallback(() => {
    setState(createInitialProgress());
  }, []);

  const todayXp = state.dailyXpByDate[getTodayKey()] ?? 0;
  const displayStreak = getDisplayStreak(state);
  const dueCardsCount = useMemo(
    () => Object.values(state.srsCards).filter((c) => isCardDue(c)).length,
    [state.srsCards]
  );

  const value = useMemo(
    () => ({
      state,
      todayXp,
      displayStreak,
      dueCardsCount,
      completeLessonRound,
      submitGameScore,
      awardXp,
      seedLessonVocab,
      reviewCard,
      toggleStar,
      addMistake,
      clearMistake,
      resolveExerciseMistake,
      clearMistakesAll,
      submitExamResult,
      submitSkillExam,
      logSkillActivity,
      toggleSkipTask,
      setDailyFocus,
      clearDailyTask,
      resetToday,
      startExtraSession,
      closeExtraSession,
      claimDailyBonus,
      saveTutorValidation,
      patchSettings,
      getExportJson,
      importJson,
      resetAll,
    }),
    [
      state,
      todayXp,
      displayStreak,
      dueCardsCount,
      completeLessonRound,
      submitGameScore,
      awardXp,
      seedLessonVocab,
      reviewCard,
      toggleStar,
      addMistake,
      clearMistake,
      resolveExerciseMistake,
      clearMistakesAll,
      submitExamResult,
      submitSkillExam,
      logSkillActivity,
      toggleSkipTask,
      setDailyFocus,
      clearDailyTask,
      resetToday,
      startExtraSession,
      closeExtraSession,
      claimDailyBonus,
      saveTutorValidation,
      patchSettings,
      getExportJson,
      importJson,
      resetAll,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within ProgressProvider');
  return ctx;
}

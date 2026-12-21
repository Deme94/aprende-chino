import { describe, expect, it } from 'vitest';
import {
  addXp,
  clearAllMistakes,
  createInitialProgress,
  exportProgressJson,
  importProgressJson,
  isLessonMastered,
  recordGameScore,
  recordLessonRoundCompletion,
  recordMistake,
  resetDailyTask,
  resetTodayPlan,
  resolveMistakesForExercise,
  setDailyFocusLesson,
  STORAGE_KEY,
  upsertSrsCardsFromLesson,
  validateProgress,
} from '../store/progressStore';
import { ALL_LESSONS } from '../data/curriculum';

describe('NihaoES progressStore', () => {
  it('uses isolated localStorage key separate from HolaChino', () => {
    expect(STORAGE_KEY).toBe('nihaoes_progress_v1');
  });

  it('tracks XP, streak, and 3-round mastery crowns without phantom skill logging', () => {
    let s = createInitialProgress();
    s = addXp(s, 30, '2026-12-20');
    expect(s.xp).toBe(30);
    expect(s.streak.current).toBe(1);

    // Failed attempt (<80%) is NOT considered mastered
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 1, 50, 15, 500, '2026-12-20');
    expect(isLessonMastered(s.completedLessons['hsk0-u1-l1'])).toBe(false);

    // Passing rounds mark mastery and pin focusLessonId without auto-logging listening/writing/speaking
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 1, 88, 35, 1000, '2026-12-20');
    expect(isLessonMastered(s.completedLessons['hsk0-u1-l1'])).toBe(true);
    expect(s.completedLessons['hsk0-u1-l1'].masteryLevel).toBe(1);
    expect(s.dailyActivityByDate?.['2026-12-20']?.focusLessonId).toBe('hsk0-u1-l1');
    expect(s.dailyActivityByDate?.['2026-12-20']?.lesson).toBe(2);
    expect(s.dailyActivityByDate?.['2026-12-20']?.listening).toBe(0);
    expect(s.dailyActivityByDate?.['2026-12-20']?.speaking).toBe(0);
    expect(s.dailyActivityByDate?.['2026-12-20']?.writing).toBe(0);

    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 2, 92, 45, 2000, '2026-12-20');
    expect(s.completedLessons['hsk0-u1-l1'].masteryLevel).toBe(2);
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 3, 95, 45, 3000, '2026-12-20');
    expect(s.completedLessons['hsk0-u1-l1'].masteryLevel).toBe(3);
    expect(s.dailyActivityByDate?.['2026-12-20']?.speaking).toBe(0);
    expect(s.dailyActivityByDate?.['2026-12-20']?.writing).toBe(0);

    // Games only log review, never listening/writing
    s = recordGameScore(s, 'ear-HSK0', 120, 20, '2026-12-20');
    s = recordGameScore(s, 'cloze-HSK0', 80, 20, '2026-12-20');
    expect(s.dailyActivityByDate?.['2026-12-20']?.review).toBe(2);
    expect(s.dailyActivityByDate?.['2026-12-20']?.listening).toBe(0);
    expect(s.dailyActivityByDate?.['2026-12-20']?.writing).toBe(0);
  });

  it('keeps completedLessons, xp, streak, and srsCards intact across daily plan manual controls', () => {
    const todayNoon = new Date(2026, 11, 20, 12, 0, 0).getTime();
    let s = recordLessonRoundCompletion(createInitialProgress(), 'hsk0-u1-l1', 1, 90, 45, todayNoon, '2026-12-20');
    const savedCompleted = s.completedLessons;
    const savedXp = s.xp;
    const savedStreak = s.streak;
    const savedSrs = s.srsCards;

    s = setDailyFocusLesson(s, 'hsk0-u1-l2', '2026-12-20');
    expect(s.dailyActivityByDate?.['2026-12-20']?.focusLessonId).toBe('hsk0-u1-l2');
    expect(s.dailyActivityByDate?.['2026-12-20']?.lesson).toBe(0);
    expect(s.completedLessons).toBe(savedCompleted);
    expect(s.xp).toBe(savedXp);
    expect(s.streak).toBe(savedStreak);
    expect(s.srsCards).toBe(savedSrs);

    s = setDailyFocusLesson(s, 'hsk0-u1-l1', '2026-12-20');
    expect(s.dailyActivityByDate?.['2026-12-20']?.lesson).toBe(1);

    s = resetDailyTask(s, 'lesson', '2026-12-20');
    expect(s.dailyActivityByDate?.['2026-12-20']?.lesson).toBe(0);
    expect(s.completedLessons).toBe(savedCompleted);

    s = resetTodayPlan(s, '2026-12-20');
    expect(s.dailyActivityByDate?.['2026-12-20']).toBeUndefined();
    expect(s.completedLessons).toBe(savedCompleted);
    expect(s.xp).toBe(savedXp);
    expect(s.streak).toBe(savedStreak);
    expect(s.srsCards).toBe(savedSrs);
  });

  it('prunes unstarred ghost SRS cards from unstudied lessons on validateProgress', () => {
    const l1 = ALL_LESSONS.find((l) => l.id === 'hsk0-u1-l1')!;
    const l3 = ALL_LESSONS.find((l) => l.id === 'hsk0-u2-l1')!;
    let s = recordLessonRoundCompletion(createInitialProgress(), l1.id, 1, 90, 40, 1000, '2026-12-20');
    s = upsertSrsCardsFromLesson(s, l1.vocab, l1.id, l1.level, 1000);
    s = upsertSrsCardsFromLesson(s, l3.vocab, l3.id, l3.level, 1000);

    // Manually star the first card of l3 to ensure starred cards are preserved
    const starredId = l3.vocab[0].id;
    s = {
      ...s,
      starredVocabIds: [starredId],
    };

    const validated = validateProgress(JSON.parse(JSON.stringify(s)));
    expect(validated).not.toBeNull();
    expect(Object.keys(validated!.srsCards)).toContain(l1.vocab[0].id);
    expect(Object.keys(validated!.srsCards)).toContain(starredId);
    expect(Object.keys(validated!.srsCards)).not.toContain(l3.vocab[1].id);
    expect(Object.keys(validated!.srsCards)).toHaveLength(l1.vocab.length + 1);

    // Fresh account with no completed lessons keeps manually imported starter cards
    const fresh = upsertSrsCardsFromLesson(createInitialProgress(), l1.vocab, l1.id, l1.level, 1000);
    const validatedFresh = validateProgress(JSON.parse(JSON.stringify(fresh)));
    expect(Object.keys(validatedFresh!.srsCards)).toHaveLength(l1.vocab.length);
  });

  it('stores audioText on mistakes, resolves by exerciseId, and clears all without touching progress', () => {
    let s = recordLessonRoundCompletion(createInitialProgress(), 'hsk0-u1-l1', 1, 90, 40, 1000, '2026-12-20');
    const savedCompleted = s.completedLessons;
    const savedXp = s.xp;
    const savedStreak = s.streak;
    const savedSrs = s.srsCards;

    s = recordMistake(
      s,
      {
        lessonId: 'hsk0-u1-l1-r1',
        exerciseId: 'e0-1-2',
        level: 'HSK0',
        prompt: 'Audio: "没关系" — Escucha y elige el significado correcto:',
        audioText: '没关系',
        userAnswer: 'Gracias',
        expectedAnswer: 'No pasa nada',
        explanationEs: '没关系 = no pasa nada.',
      },
      2000
    );
    s = recordMistake(
      s,
      {
        lessonId: 'practice-HSK0-1',
        exerciseId: 'e0-1-2',
        level: 'HSK0',
        prompt: 'Audio: "没关系" — Escucha y elige el significado correcto:',
        audioText: '没关系',
        userAnswer: 'Lo siento',
        expectedAnswer: 'No pasa nada',
        explanationEs: '没关系 = no pasa nada.',
      },
      3000
    );
    s = recordMistake(
      s,
      {
        lessonId: 'hsk0-u1-l1-r1',
        exerciseId: 'e0-1-2',
        level: 'HSK0',
        prompt: 'Audio: "没关系" — Escucha y elige el significado correcto:',
        audioText: '没关系',
        userAnswer: 'Hola usted',
        expectedAnswer: 'No pasa nada',
        explanationEs: '没关系 = no pasa nada.',
      },
      4000
    );
    s = recordMistake(
      s,
      {
        lessonId: 'hsk0-u1-l2-r1',
        exerciseId: 'e0-2-1',
        level: 'HSK0',
        prompt: '¿Cómo se pregunta "¿De qué país eres?"?',
        userAnswer: '你叫什么名字？',
        expectedAnswer: '你是哪国人？',
        explanationEs: '哪国人 = de qué país.',
      },
      5000
    );

    expect(s.mistakes['hsk0-u1-l1-r1::e0-1-2']?.audioText).toBe('没关系');
    expect(s.mistakes['hsk0-u1-l1-r1::e0-1-2']?.count).toBe(2);
    expect(Object.keys(s.mistakes)).toHaveLength(3);

    s = resolveMistakesForExercise(s, 'e0-1-2');
    expect(Object.keys(s.mistakes)).toEqual(['hsk0-u1-l2-r1::e0-2-1']);

    s = clearAllMistakes(s);
    expect(Object.keys(s.mistakes)).toHaveLength(0);
    expect(s.completedLessons).toBe(savedCompleted);
    expect(s.xp).toBe(savedXp);
    expect(s.streak).toBe(savedStreak);
    expect(s.srsCards).toBe(savedSrs);
  });

  it('exports and imports JSON safely', () => {
    const s = addXp(createInitialProgress(), 50, '2026-12-20');
    const json = exportProgressJson(s);
    const res = importProgressJson(json);
    expect(res.error).toBeNull();
    expect(res.state?.xp).toBe(50);
    expect(validateProgress({ bad: true })).toBeNull();
  });
});

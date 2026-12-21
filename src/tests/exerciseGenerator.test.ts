import { describe, expect, it } from 'vitest';
import { ALL_LESSONS } from '../data/curriculum';
import { createInitialProgress, recordLessonRoundCompletion, upsertSrsCardsFromLesson } from '../store/progressStore';
import { buildAdaptiveCoursePractice, buildLessonRound } from '../utils/exerciseGenerator';

describe('Chinese exerciseGenerator', () => {
  it('builds 3 non-empty rounds per lesson with valid option bounds', () => {
    const lesson = ALL_LESSONS[0];
    for (const r of [1, 2, 3] as const) {
      const round = buildLessonRound(lesson, r, 'seed');
      expect(round.length).toBeGreaterThanOrEqual(5);
      for (const ex of round) {
        if (ex.type === 'multiple-choice' || ex.type === 'listening-choice' || ex.type === 'dialogue-complete') {
          expect(ex.correctIndex).toBeGreaterThanOrEqual(0);
          expect(ex.correctIndex).toBeLessThan(ex.options.length);
        }
      }
    }
  });

  it('builds 15-question adaptive practice scoped to lesson 1 on Day 1 with unique IDs', () => {
    const items = buildAdaptiveCoursePractice('HSK0', createInitialProgress(), 15);
    expect(items).toHaveLength(15);

    const ids = new Set(items.map((it) => it.id));
    expect(ids.size).toBe(15);

    const lesson1 = ALL_LESSONS.find((l) => l.id === 'hsk0-u1-l1')!;
    const allowedExerciseIds = new Set(lesson1.exercises.map((e) => e.id));
    const allowedVocabIds = new Set(lesson1.vocab.map((v) => v.id));

    for (const ex of items) {
      const baseId = ex.id.replace(/-u\d+$/, '');
      if (baseId.startsWith('gen-')) {
        const matchedLesson1Word = [...allowedVocabIds].some((vid) => baseId.includes(vid));
        expect(matchedLesson1Word).toBe(true);
      } else {
        expect(allowedExerciseIds.has(baseId)).toBe(true);
      }
    }
  });

  it('excludes ghost unstudied SRS cards (like Números) and keeps distractors scoped to studied lessons', () => {
    const l1 = ALL_LESSONS.find((l) => l.id === 'hsk0-u1-l1')!;
    const l2 = ALL_LESSONS.find((l) => l.id === 'hsk0-u1-l2')!;
    const l3 = ALL_LESSONS.find((l) => l.id === 'hsk0-u2-l1')!;

    let s = createInitialProgress();
    const todayNoon = new Date(2026, 11, 20, 12, 0, 0).getTime();
    s = recordLessonRoundCompletion(s, l1.id, 1, 90, 40, todayNoon - 1000, '2026-12-19');
    s = recordLessonRoundCompletion(s, l2.id, 1, 90, 40, todayNoon, '2026-12-20');
    // Simulate ghost auto-seeded cards from visiting Números (uncompleted lesson)
    s = upsertSrsCardsFromLesson(s, l1.vocab, l1.id, l1.level, 0);
    s = upsertSrsCardsFromLesson(s, l2.vocab, l2.id, l2.level, 0);
    s = upsertSrsCardsFromLesson(s, l3.vocab, l3.id, l3.level, 0);

    const items = buildAdaptiveCoursePractice('HSK0', s, 15, l2.id);
    expect(items).toHaveLength(15);

    const allowedExerciseIds = new Set([...l1.exercises, ...l2.exercises].map((e) => e.id));
    const allowedVocabIds = new Set([...l1.vocab, ...l2.vocab].map((v) => v.id));
    const allowedEs = new Set([...l1.vocab, ...l2.vocab].map((v) => v.es));
    const l3VocabIds = new Set(l3.vocab.map((v) => v.id));

    for (const ex of items) {
      const baseId = ex.id.replace(/-u\d+$/, '');
      if (baseId.startsWith('gen-')) {
        expect([...l3VocabIds].some((vid) => baseId.includes(vid))).toBe(false);
        expect([...allowedVocabIds].some((vid) => baseId.includes(vid))).toBe(true);
        if (ex.type === 'multiple-choice' || ex.type === 'listening-choice') {
          for (const opt of ex.options) {
            expect(allowedEs.has(opt)).toBe(true);
          }
        }
      } else {
        expect(allowedExerciseIds.has(baseId)).toBe(true);
      }
    }
  });

  it('caps adaptive practice by maxLessonId when Tema de hoy is set to an earlier lesson', () => {
    const l1 = ALL_LESSONS.find((l) => l.id === 'hsk0-u1-l1')!;
    const l2 = ALL_LESSONS.find((l) => l.id === 'hsk0-u1-l2')!;
    const l3 = ALL_LESSONS.find((l) => l.id === 'hsk0-u2-l1')!;

    let s = createInitialProgress();
    const t = new Date(2026, 11, 20, 12, 0, 0).getTime();
    s = recordLessonRoundCompletion(s, l1.id, 1, 90, 40, t - 2000, '2026-12-19');
    s = recordLessonRoundCompletion(s, l2.id, 1, 90, 40, t - 1000, '2026-12-20');
    s = recordLessonRoundCompletion(s, l3.id, 1, 90, 40, t, '2026-12-20');

    const items = buildAdaptiveCoursePractice('HSK0', s, 15, l2.id);
    const allowedExerciseIds = new Set([...l1.exercises, ...l2.exercises].map((e) => e.id));
    const allowedVocabIds = new Set([...l1.vocab, ...l2.vocab].map((v) => v.id));

    for (const ex of items) {
      const baseId = ex.id.replace(/-u\d+$/, '');
      if (baseId.startsWith('gen-')) {
        expect([...allowedVocabIds].some((vid) => baseId.includes(vid))).toBe(true);
      } else {
        expect(allowedExerciseIds.has(baseId)).toBe(true);
      }
    }
  });
});

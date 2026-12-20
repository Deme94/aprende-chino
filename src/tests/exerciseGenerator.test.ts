import { describe, expect, it } from 'vitest';
import { ALL_LESSONS } from '../data/curriculum';
import { createInitialProgress } from '../store/progressStore';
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
});

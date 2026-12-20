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

  it('builds 15-question adaptive practice', () => {
    const items = buildAdaptiveCoursePractice('HSK0', createInitialProgress(), 15);
    expect(items).toHaveLength(15);
  });
});

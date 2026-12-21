import { describe, expect, it } from 'vitest';
import {
  addXp,
  createInitialProgress,
  exportProgressJson,
  importProgressJson,
  isLessonMastered,
  recordGameScore,
  recordLessonRoundCompletion,
  STORAGE_KEY,
  validateProgress,
} from '../store/progressStore';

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

  it('exports and imports JSON safely', () => {
    const s = addXp(createInitialProgress(), 50, '2026-12-20');
    const json = exportProgressJson(s);
    const res = importProgressJson(json);
    expect(res.error).toBeNull();
    expect(res.state?.xp).toBe(50);
    expect(validateProgress({ bad: true })).toBeNull();
  });
});

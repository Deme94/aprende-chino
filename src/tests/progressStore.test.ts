import { describe, expect, it } from 'vitest';
import {
  addXp,
  createInitialProgress,
  exportProgressJson,
  importProgressJson,
  recordLessonRoundCompletion,
  STORAGE_KEY,
  validateProgress,
} from '../store/progressStore';

describe('NihaoES progressStore', () => {
  it('uses isolated localStorage key separate from HolaChino', () => {
    expect(STORAGE_KEY).toBe('nihaoes_progress_v1');
  });

  it('tracks XP, streak, and 3-round mastery crowns', () => {
    let s = createInitialProgress();
    s = addXp(s, 30, '2026-12-20');
    expect(s.xp).toBe(30);
    expect(s.streak.current).toBe(1);

    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 1, 88, 35, 1000, '2026-12-20');
    expect(s.completedLessons['hsk0-u1-l1'].masteryLevel).toBe(1);
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 2, 92, 45, 2000, '2026-12-20');
    expect(s.completedLessons['hsk0-u1-l1'].masteryLevel).toBe(2);
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 3, 95, 45, 3000, '2026-12-20');
    expect(s.completedLessons['hsk0-u1-l1'].masteryLevel).toBe(3);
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

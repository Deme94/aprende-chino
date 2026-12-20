import { describe, expect, it } from 'vitest';
import {
  ALL_SKILL_EXAMS_COUNT,
  LISTENING_EXAMS,
  READING_EXAMS,
  SPEAKING_EXAMS,
  WRITING_EXAMS,
} from '../data/skillExams';
import {
  claimDailyPlanBonus,
  createInitialProgress,
  logDailyActivity,
  recordLessonRoundCompletion,
  recordSkillExamResult,
  toggleSkipDailyTask,
  updateSettings,
} from '../store/progressStore';
import { buildDailyPlan } from '../utils/dailyPlan';

const TODAY = '2026-12-20';

describe('Chinese daily plan and 32 skill exams', () => {
  it('contains 32 unique skill exams (8 per skill) with Pinyin blocks on writing exams', () => {
    expect(LISTENING_EXAMS).toHaveLength(8);
    expect(SPEAKING_EXAMS).toHaveLength(8);
    expect(WRITING_EXAMS).toHaveLength(8);
    expect(READING_EXAMS).toHaveLength(8);
    expect(ALL_SKILL_EXAMS_COUNT).toBe(32);

    for (const w of WRITING_EXAMS) {
      expect(w.targetHintsPinyin.length).toBe(w.targetHints.length);
      expect(w.wordBlocks.length).toBeGreaterThanOrEqual(8);
      expect(w.starterTemplateEs.length).toBeGreaterThan(10);
    }
  });

  it('uses beginner-safe Day-1 routes and keeps writing optional by default', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45 });
    const day1 = buildDailyPlan(s, TODAY);
    expect(day1.tasks).toHaveLength(6);
    expect(day1.tasks.some((t) => t.id === 'writing')).toBe(false);
    expect(day1.tasks.find((t) => t.id === 'listening')?.to).toBe('/phonetics?daily=1');
    expect(day1.tasks.find((t) => t.id === 'speaking')?.to).toBe('/lesson/hsk0-u1-l1?tab=speaking&daily=1');
    expect(day1.tasks.find((t) => t.id === 'reading')?.to).toBe('/lesson/hsk0-u1-l1?tab=dialogue&daily=1');

    s = updateSettings(s, { includeWriting: true });
    expect(buildDailyPlan(s, TODAY).tasks).toHaveLength(7);

    s = updateSettings(s, { dailyMinutes: 30, includeWriting: false });
    expect(buildDailyPlan(s, TODAY).tasks).toHaveLength(4);
    s = updateSettings(s, { dailyMinutes: 30, includeWriting: true });
    expect(buildDailyPlan(s, TODAY).tasks).toHaveLength(5);
  });

  it('unlocks skill exams after 2 completed HSK0 lessons and advances after passing', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45, includeWriting: true });
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 1, 90, 40, 1000, TODAY);
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l2', 1, 90, 40, 1000, TODAY);

    const p1 = buildDailyPlan(s, TODAY);
    expect(p1.tasks).toHaveLength(7);
    expect(p1.tasks.find((t) => t.id === 'listening')?.to).toContain('exam=clst-0-1');

    s = recordSkillExamResult(s, { examId: 'clst-0-1', skill: 'listening', level: 'HSK0', score: 100, passed: true }, 40, 1000, TODAY);
    const p2 = buildDailyPlan(s, TODAY);
    expect(p2.tasks.find((t) => t.id === 'listening')?.to).toContain('exam=clst-0-2');
  });

  it('handles skip/unskip and prevents 100%-skip bonus abuse', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 15 });
    s = toggleSkipDailyTask(s, 'lesson', TODAY);
    s = toggleSkipDailyTask(s, 'listening', TODAY);
    s = toggleSkipDailyTask(s, 'speaking', TODAY);
    expect(buildDailyPlan(s, TODAY).allDone).toBe(false);

    s = logDailyActivity(s, 'lesson', 1, TODAY);
    const p = buildDailyPlan(s, TODAY);
    expect(p.allDone).toBe(true);
    expect(p.tasks.find((t) => t.id === 'lesson')?.skipped).toBe(false);

    s = claimDailyPlanBonus(s, TODAY);
    const xpAfterFirst = s.xp;
    s = claimDailyPlanBonus(s, TODAY);
    expect(s.xp).toBe(xpAfterFirst);
  });
});

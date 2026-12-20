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
  recordSkillExamResult,
  toggleSkipDailyTask,
  updateSettings,
} from '../store/progressStore';
import { buildDailyPlan } from '../utils/dailyPlan';

const TODAY = '2026-12-20';

describe('Chinese daily plan and 32 skill exams', () => {
  it('contains 32 unique skill exams (8 per skill)', () => {
    expect(LISTENING_EXAMS).toHaveLength(8);
    expect(SPEAKING_EXAMS).toHaveLength(8);
    expect(WRITING_EXAMS).toHaveLength(8);
    expect(READING_EXAMS).toHaveLength(8);
    expect(ALL_SKILL_EXAMS_COUNT).toBe(32);
  });

  it('builds 15/30/45 autopilot deep-links and advances listening exam after passing', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45 });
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

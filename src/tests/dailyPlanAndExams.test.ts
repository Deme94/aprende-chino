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
  closeExtraDailySession,
  createInitialProgress,
  logDailyActivity,
  recordLessonRoundCompletion,
  recordSkillExamResult,
  resetDailyTask,
  resetTodayPlan,
  setDailyFocusLesson,
  startExtraDailySession,
  toggleSkipDailyTask,
  updateSettings,
} from '../store/progressStore';
import { buildDailyPlan } from '../utils/dailyPlan';

const TODAY = '2026-12-20';
const TOMORROW = '2026-12-21';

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

  it('pins today focus lesson mid-session without jumping to Números or auto-marking other skills', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45, includeWriting: false });
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 1, 90, 40, 1000, '2026-12-19');

    // Now on TODAY, user completes Round 1 of Lesson 2 ("Me llamo...")
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l2', 1, 90, 40, 2000, TODAY);
    const sameDay = buildDailyPlan(s, TODAY);

    // Focus stays anchored on Lesson 2 (does NOT jump to hsk0-u2-l1 Números)
    expect(sameDay.nextLessonId).toBe('hsk0-u1-l2');
    expect(sameDay.tasks.find((t) => t.id === 'lesson')?.completed).toBe(true);
    expect(sameDay.tasks.find((t) => t.id === 'listening')?.completed).toBe(false);
    expect(sameDay.tasks.find((t) => t.id === 'speaking')?.completed).toBe(false);
    expect(sameDay.tasks.find((t) => t.id === 'reading')?.completed).toBe(false);
    expect(sameDay.tasks.find((t) => t.id === 'speaking')?.to).toBe('/lesson/hsk0-u1-l2?tab=speaking&daily=1');
    expect(sameDay.tasks.find((t) => t.id === 'reading')?.to).toBe('/lesson/hsk0-u1-l2?tab=dialogue&daily=1');

    // Next day cleanly advances to Lesson 3 (Números): listening unlocks clst-0-1,
    // while speaking & reading stay anchored to Lesson 3 instead of jumping to Unit 4 exams
    const nextDay = buildDailyPlan(s, TOMORROW);
    expect(nextDay.nextLessonId).toBe('hsk0-u2-l1');
    expect(nextDay.tasks.find((t) => t.id === 'listening')?.to).toContain('exam=clst-0-1');
    expect(nextDay.tasks.find((t) => t.id === 'speaking')?.to).toBe('/lesson/hsk0-u2-l1?tab=speaking&daily=1');
    expect(nextDay.tasks.find((t) => t.id === 'reading')?.to).toBe('/lesson/hsk0-u2-l1?tab=dialogue&daily=1');

    s = recordSkillExamResult(s, { examId: 'clst-0-1', skill: 'listening', level: 'HSK0', score: 100, passed: true }, 40, 3000, TOMORROW);
    const afterExam = buildDailyPlan(s, TOMORROW);
    expect(afterExam.tasks.find((t) => t.id === 'listening')?.to).toContain('exam=clst-0-2');
  });

  it('unlocks level-wide speaking and reading exams starting in Unit 4 (index >= 6)', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45, includeWriting: false });
    const earlierIds = ['hsk0-u1-l1', 'hsk0-u1-l2', 'hsk0-u2-l1', 'hsk0-u2-l2', 'hsk0-u3-l1', 'hsk0-u3-l2'];
    earlierIds.forEach((id, i) => {
      s = recordLessonRoundCompletion(s, id, 1, 90, 40, new Date(2026, 11, 10 + i, 12, 0, 0).getTime(), `2026-12-${10 + i}`);
    });

    const unit4Day = buildDailyPlan(s, TODAY);
    expect(unit4Day.nextLessonId).toBe('hsk0-u4-l1');
    expect(unit4Day.tasks.find((t) => t.id === 'speaking')?.to).toContain('exam=cspk-0-1');
    expect(unit4Day.tasks.find((t) => t.id === 'reading')?.to).toContain('exam=crdg-0-1');
  });

  it('auto-infers today focusLessonId for pre-fix localStorage records without jumping ahead', () => {
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45, includeWriting: false });
    s = {
      ...s,
      completedLessons: {
        'hsk0-u1-l1': {
          lessonId: 'hsk0-u1-l1',
          completedAt: new Date(2026, 11, 19, 12, 0, 0).getTime(),
          bestScore: 95,
          attempts: 1,
          roundsCompleted: [1],
          masteryLevel: 1,
        },
        'hsk0-u1-l2': {
          lessonId: 'hsk0-u1-l2',
          completedAt: new Date(2026, 11, 20, 12, 0, 0).getTime(),
          bestScore: 90,
          attempts: 1,
          roundsCompleted: [1],
          masteryLevel: 1,
        },
      },
      dailyActivityByDate: {
        [TODAY]: {
          lesson: 1,
          listening: 1,
          speaking: 0,
          writing: 0,
          reading: 0,
          review: 1,
          practice: 0,
        },
      },
    };

    const plan = buildDailyPlan(s, TODAY);
    expect(plan.nextLessonId).toBe('hsk0-u1-l2');
    expect(plan.tasks.find((t) => t.id === 'speaking')?.to).toBe('/lesson/hsk0-u1-l2?tab=speaking&daily=1');
    expect(plan.tasks.find((t) => t.id === 'reading')?.to).toBe('/lesson/hsk0-u1-l2?tab=dialogue&daily=1');
  });

  it('supports manual focus switch, task uncheck, and today reset without touching syllabus progress', () => {
    const todayNoon = new Date(2026, 11, 20, 12, 0, 0).getTime();
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 45, includeWriting: false });
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l2', 1, 90, 40, todayNoon, TODAY);
    s = logDailyActivity(s, 'listening', 1, TODAY);

    const beforeCompleted = s.completedLessons;
    const beforeXp = s.xp;
    const beforeStreak = s.streak;
    const beforeSrs = s.srsCards;

    // Switching to an uncompleted lesson clears today's lesson checkmark
    s = setDailyFocusLesson(s, 'hsk0-u2-l1', TODAY);
    expect(buildDailyPlan(s, TODAY).nextLessonId).toBe('hsk0-u2-l1');
    expect(buildDailyPlan(s, TODAY).tasks.find((t) => t.id === 'lesson')?.completed).toBe(false);

    // Switching back to the lesson completed today restores today's lesson checkmark
    s = setDailyFocusLesson(s, 'hsk0-u1-l2', TODAY);
    expect(buildDailyPlan(s, TODAY).nextLessonId).toBe('hsk0-u1-l2');
    expect(buildDailyPlan(s, TODAY).tasks.find((t) => t.id === 'lesson')?.completed).toBe(true);

    // Unchecking a single task only clears that daily checkbox
    s = resetDailyTask(s, 'listening', TODAY);
    expect(buildDailyPlan(s, TODAY).tasks.find((t) => t.id === 'listening')?.completed).toBe(false);
    expect(buildDailyPlan(s, TODAY).tasks.find((t) => t.id === 'lesson')?.completed).toBe(true);

    // Resetting today clears daily checklist while keeping syllabus progress untouched
    s = resetTodayPlan(s, TODAY);
    expect(s.dailyActivityByDate?.[TODAY]).toBeUndefined();
    expect(s.completedLessons).toBe(beforeCompleted);
    expect(s.xp).toBe(beforeXp);
    expect(s.streak).toBe(beforeStreak);
    expect(s.srsCards).toBe(beforeSrs);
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

  it('supports extra daily sessions, auto-claims pending bonus, and closes cleanly without double-counting', () => {
    const todayNoon = new Date(2026, 11, 20, 12, 0, 0).getTime();
    let s = updateSettings(createInitialProgress(), { dailyMinutes: 15 });
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l1', 1, 90, 40, todayNoon, TODAY);
    s = logDailyActivity(s, 'listening', 1, TODAY);
    s = logDailyActivity(s, 'speaking', 1, TODAY);

    const p1 = buildDailyPlan(s, TODAY);
    expect(p1.allDone).toBe(true);
    expect(p1.sessionBonusXp).toBe(60);
    expect(p1.completedSessionsTotal).toBe(1);
    const xpBeforeExtra = s.xp;

    // Start Session #2 (30 min) without claiming Session #1 bonus first -> auto-claims +60 XP
    s = startExtraDailySession(s, 30, TODAY);
    expect(s.xp).toBe(xpBeforeExtra + 60);
    const p2 = buildDailyPlan(s, TODAY);
    expect(p2.sessionsCompletedToday).toBe(1);
    expect(p2.isExtraSession).toBe(true);
    expect(p2.sessionNumber).toBe(2);
    expect(p2.sessionBonusXp).toBe(40);
    expect(p2.minutes).toBe(30);
    expect(p2.completedCount).toBe(0);
    expect(p2.nextLessonId).toBe('hsk0-u1-l2');

    // Close extra session early -> clean completed state, nothing pending
    s = closeExtraDailySession(s, TODAY);
    const closed = buildDailyPlan(s, TODAY);
    expect(closed.closedForToday).toBe(true);
    expect(closed.allDone).toBe(true);
    expect(closed.percent).toBe(100);
    expect(closed.nextTask).toBeNull();
    expect(closed.completedSessionsTotal).toBe(1);
    const xpWhileClosed = s.xp;

    // Restart extra session from closedForToday -> no double count, no duplicate bonus
    s = startExtraDailySession(s, 15, TODAY);
    expect(s.xp).toBe(xpWhileClosed);
    const p2Restart = buildDailyPlan(s, TODAY);
    expect(p2Restart.sessionsCompletedToday).toBe(1);
    expect(p2Restart.minutes).toBe(15);
    expect(p2Restart.isExtraSession).toBe(true);

    // Complete Session #2 and claim +40 XP bonus once
    s = recordLessonRoundCompletion(s, 'hsk0-u1-l2', 1, 90, 40, todayNoon + 1000, TODAY);
    s = logDailyActivity(s, 'listening', 1, TODAY);
    s = logDailyActivity(s, 'speaking', 1, TODAY);
    const p2Done = buildDailyPlan(s, TODAY);
    expect(p2Done.allDone).toBe(true);
    expect(p2Done.completedSessionsTotal).toBe(2);
    const xpBeforeSecondBonus = s.xp;
    s = claimDailyPlanBonus(s, TODAY);
    expect(s.xp).toBe(xpBeforeSecondBonus + 40);
    s = claimDailyPlanBonus(s, TODAY);
    expect(s.xp).toBe(xpBeforeSecondBonus + 40);
  });
});

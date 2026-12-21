import { describe, expect, it } from 'vitest';
import {
  clearDailyDrafts,
  clearDailyResume,
  clearExamDraft,
  clearExerciseDraft,
  clearExerciseDraftsByPrefix,
  clearResumeTarget,
  DRAFT_STORAGE_KEY,
  getDailyResume,
  getExamDraft,
  getExerciseDraft,
  getLatestResumeTarget,
  saveDailyResume,
  saveExamDraft,
  saveExerciseDraft,
} from '../utils/sessionDraft';

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear() { m.clear(); },
    getItem(k) { return m.get(k) ?? null; },
    key(i) { return Array.from(m.keys())[i] ?? null; },
    removeItem(k) { m.delete(k); },
    setItem(k, v) { m.set(k, v); },
  };
}

describe('NihaoES sessionDraft', () => {
  const TODAY = '2026-12-20';
  const NOW = new Date(2026, 11, 20, 11, 0, 0).getTime();

  it('uses isolated draft key separate from HolaChino', () => {
    expect(DRAFT_STORAGE_KEY).toBe('nihaoes_drafts_v1');
  });

  it('saves, restores, prioritizes, and clears drafts', () => {
    const st = memoryStorage();
    saveDailyResume({ date: '2026-12-19', route: '/lesson/hsk0-u1-l1?daily=1', taskId: 'lesson', labelEs: 'Ayer', updatedAt: NOW - 86_400_000 }, st);
    expect(getDailyResume(TODAY, st)).toBeNull();

    saveExerciseDraft({
      key: 'k1',
      route: '/lesson/hsk0-u1-l1?round=1&daily=1',
      labelEs: 'Saludos · Ronda 1',
      queueIds: ['a', 'b', 'c'],
      currentIndex: 1,
      firstAttemptResults: { a: true },
      retryCounts: {},
      clearedRetries: 0,
      combo: 1,
      maxCombo: 1,
      updatedAt: NOW - 1000,
    }, st);
    expect(getExerciseDraft('k1', st)?.currentIndex).toBe(1);
    expect(getLatestResumeTarget(TODAY, st)?.kind).toBe('exercise');

    saveExamDraft({
      examId: 'cwrt-0-1',
      skill: 'writing',
      route: '/exams?skill=writing&exam=cwrt-0-1&daily=1',
      labelEs: 'Writing: Presentación',
      writingText: '你好我叫大卫',
      updatedAt: NOW,
    }, st);
    expect(getExamDraft('cwrt-0-1', st)?.writingText).toBe('你好我叫大卫');
    expect(getLatestResumeTarget(TODAY, st)?.kind).toBe('exam');

    clearExamDraft('cwrt-0-1', st);
    clearExerciseDraft('k1', st);
    clearDailyResume(st);
    expect(getLatestResumeTarget(TODAY, st)).toBeNull();
  });

  it('prunes legacy practice-* drafts, deduplicates lessonId prefixes, and clears daily drafts', () => {
    const st = memoryStorage();
    // Simulate legacy orphaned practice-* draft stored in localStorage
    st.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        exercises: {
          'practice-HSK0-1::HSK0 Mix #1::gen-mc-v0-1-12345': {
            key: 'practice-HSK0-1::HSK0 Mix #1::gen-mc-v0-1-12345',
            route: '/practice/HSK0?daily=1',
            labelEs: 'HSK0 Práctica mixta',
            queueIds: ['a', 'b', 'c', 'd', 'e'],
            currentIndex: 3,
            firstAttemptResults: {},
            retryCounts: {},
            clearedRetries: 0,
            combo: 0,
            maxCombo: 0,
            updatedAt: NOW,
          },
        },
        exams: {},
        dailyResume: null,
      })
    );
    expect(getLatestResumeTarget(TODAY, st)).toBeNull();

    // Deduplicate same lessonId:: prefix on save
    saveExerciseDraft({
      key: 'hsk0-u1-l2-r1::Ronda 1/3::seed-old',
      route: '/lesson/hsk0-u1-l2?round=1',
      labelEs: 'Me llamo',
      queueIds: ['a', 'b'],
      currentIndex: 1,
      firstAttemptResults: {},
      retryCounts: {},
      clearedRetries: 0,
      combo: 0,
      maxCombo: 0,
      updatedAt: NOW - 2000,
    }, st);
    saveExerciseDraft({
      key: 'hsk0-u1-l2-r1::Ronda 1/3::seed-new',
      route: '/lesson/hsk0-u1-l2?round=1',
      labelEs: 'Me llamo',
      queueIds: ['c', 'd'],
      currentIndex: 1,
      firstAttemptResults: {},
      retryCounts: {},
      clearedRetries: 0,
      combo: 0,
      maxCombo: 0,
      updatedAt: NOW - 1000,
    }, st);
    expect(getExerciseDraft('hsk0-u1-l2-r1::Ronda 1/3::seed-old', st)).toBeNull();
    expect(getExerciseDraft('hsk0-u1-l2-r1::Ronda 1/3::seed-new', st)).not.toBeNull();

    // Clear by prefix
    clearExerciseDraftsByPrefix('hsk0-u1-l2-r1::', st);
    expect(getExerciseDraft('hsk0-u1-l2-r1::Ronda 1/3::seed-new', st)).toBeNull();

    // clearDailyDrafts removes daily=1 drafts & dailyResume while keeping non-daily drafts
    saveExerciseDraft({
      key: 'hsk0-u1-l1-r1::Ronda 1/3::daily',
      route: '/lesson/hsk0-u1-l1?round=1&daily=1',
      labelEs: 'Saludos diario',
      queueIds: ['a', 'b'],
      currentIndex: 1,
      firstAttemptResults: {},
      retryCounts: {},
      clearedRetries: 0,
      combo: 0,
      maxCombo: 0,
      updatedAt: NOW,
    }, st);
    saveExamDraft({
      examId: 'cwrt-0-1',
      skill: 'writing',
      route: '/exams?skill=writing&exam=cwrt-0-1',
      labelEs: 'Writing libre',
      writingText: '你好',
      updatedAt: NOW - 500,
    }, st);
    saveDailyResume({ date: TODAY, route: '/lesson/hsk0-u1-l1?daily=1', taskId: 'lesson', labelEs: 'Hoy', updatedAt: NOW }, st);

    clearDailyDrafts(st);
    expect(getDailyResume(TODAY, st)).toBeNull();
    expect(getExerciseDraft('hsk0-u1-l1-r1::Ronda 1/3::daily', st)).toBeNull();
    const remaining = getLatestResumeTarget(TODAY, st);
    expect(remaining?.kind).toBe('exam');
    expect(remaining?.draftKey).toBe('cwrt-0-1');

    // clearResumeTarget removes the remaining exam draft
    clearResumeTarget(remaining!, st);
    expect(getLatestResumeTarget(TODAY, st)).toBeNull();
  });
});

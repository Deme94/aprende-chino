import { describe, expect, it } from 'vitest';
import {
  clearDailyResume,
  clearExamDraft,
  clearExerciseDraft,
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
});

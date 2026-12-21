import { getTodayKey } from '../store/progressStore';
import type { DailySkillKey, SkillExamSkill } from '../types/curriculum';

export const DRAFT_STORAGE_KEY = 'nihaoes_drafts_v1';
const MAX_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface ExerciseDraft {
  key: string;
  route: string;
  labelEs: string;
  queueIds: string[];
  currentIndex: number;
  firstAttemptResults: Record<string, boolean>;
  retryCounts: Record<string, number>;
  clearedRetries: number;
  combo: number;
  maxCombo: number;
  updatedAt: number;
}

export interface ExamDraft {
  examId: string;
  skill: SkillExamSkill;
  route: string;
  labelEs: string;
  answers?: Record<string, number>;
  speakingResults?: Record<string, boolean>;
  writingText?: string;
  writingChecked?: Record<number, boolean>;
  updatedAt: number;
}

export interface DailyResumePointer {
  date: string;
  route: string;
  taskId: DailySkillKey;
  labelEs: string;
  updatedAt: number;
}

export interface DraftStore {
  exercises: Record<string, ExerciseDraft>;
  exams: Record<string, ExamDraft>;
  dailyResume: DailyResumePointer | null;
}

export interface ResumeTarget {
  route: string;
  labelEs: string;
  detailEs: string;
  updatedAt: number;
  kind: 'exercise' | 'exam' | 'daily';
  draftKey?: string;
}

function emptyStore(): DraftStore {
  return { exercises: {}, exams: {}, dailyResume: null };
}

function resolveStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function prune(store: DraftStore, now = Date.now()): DraftStore {
  const exercises: Record<string, ExerciseDraft> = {};
  for (const [k, v] of Object.entries(store.exercises)) {
    if (!v || typeof v.updatedAt !== 'number' || now - v.updatedAt > MAX_DRAFT_AGE_MS) continue;
    if (k.startsWith('practice-') || (typeof v.route === 'string' && v.route.startsWith('/practice/'))) {
      continue;
    }
    exercises[k] = v;
  }
  const exams: Record<string, ExamDraft> = {};
  for (const [k, v] of Object.entries(store.exams)) {
    if (v && typeof v.updatedAt === 'number' && now - v.updatedAt <= MAX_DRAFT_AGE_MS) {
      exams[k] = v;
    }
  }
  const dailyResume =
    store.dailyResume &&
    typeof store.dailyResume.updatedAt === 'number' &&
    now - store.dailyResume.updatedAt <= MAX_DRAFT_AGE_MS
      ? store.dailyResume
      : null;
  return { exercises, exams, dailyResume };
}

export function loadDraftStore(storage?: Storage): DraftStore {
  const st = resolveStorage(storage);
  if (!st) return emptyStore();
  try {
    const raw = st.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<DraftStore>;
    if (!parsed || typeof parsed !== 'object') return emptyStore();
    return prune({
      exercises: parsed.exercises && typeof parsed.exercises === 'object' ? parsed.exercises : {},
      exams: parsed.exams && typeof parsed.exams === 'object' ? parsed.exams : {},
      dailyResume:
        parsed.dailyResume && typeof parsed.dailyResume.route === 'string'
          ? parsed.dailyResume
          : null,
    });
  } catch {
    return emptyStore();
  }
}

export function saveDraftStore(store: DraftStore, storage?: Storage, now = Date.now()): void {
  const st = resolveStorage(storage);
  if (!st) return;
  try {
    st.setItem(DRAFT_STORAGE_KEY, JSON.stringify(prune(store, now)));
  } catch {
    // ignore quota errors
  }
}

export function saveExerciseDraft(draft: ExerciseDraft, storage?: Storage): void {
  const store = loadDraftStore(storage);
  const sepIdx = draft.key.indexOf('::');
  if (sepIdx > 0) {
    const prefix = draft.key.slice(0, sepIdx + 2);
    for (const k of Object.keys(store.exercises)) {
      if (k !== draft.key && k.startsWith(prefix)) {
        delete store.exercises[k];
      }
    }
  }
  store.exercises[draft.key] = draft;
  saveDraftStore(store, storage, draft.updatedAt);
}

export function getExerciseDraft(key: string, storage?: Storage): ExerciseDraft | null {
  return loadDraftStore(storage).exercises[key] ?? null;
}

export function clearExerciseDraft(key: string, storage?: Storage): void {
  const store = loadDraftStore(storage);
  if (!(key in store.exercises)) return;
  delete store.exercises[key];
  saveDraftStore(store, storage);
}

export function clearExerciseDraftsByPrefix(prefix: string, storage?: Storage): void {
  if (!prefix) return;
  const store = loadDraftStore(storage);
  let changed = false;
  for (const k of Object.keys(store.exercises)) {
    if (k.startsWith(prefix)) {
      delete store.exercises[k];
      changed = true;
    }
  }
  if (changed) saveDraftStore(store, storage);
}

export function saveExamDraft(draft: ExamDraft, storage?: Storage): void {
  const store = loadDraftStore(storage);
  store.exams[draft.examId] = draft;
  saveDraftStore(store, storage, draft.updatedAt);
}

export function getExamDraft(examId: string, storage?: Storage): ExamDraft | null {
  return loadDraftStore(storage).exams[examId] ?? null;
}

export function clearExamDraft(examId: string, storage?: Storage): void {
  const store = loadDraftStore(storage);
  if (!(examId in store.exams)) return;
  delete store.exams[examId];
  saveDraftStore(store, storage);
}

export function saveDailyResume(pointer: DailyResumePointer, storage?: Storage): void {
  const store = loadDraftStore(storage);
  store.dailyResume = pointer;
  saveDraftStore(store, storage, pointer.updatedAt);
}

export function getDailyResume(today = getTodayKey(), storage?: Storage): DailyResumePointer | null {
  const store = loadDraftStore(storage);
  if (!store.dailyResume || store.dailyResume.date !== today) return null;
  return store.dailyResume;
}

export function clearDailyResume(storage?: Storage): void {
  const store = loadDraftStore(storage);
  if (!store.dailyResume) return;
  store.dailyResume = null;
  saveDraftStore(store, storage);
}

export function clearDailyDrafts(storage?: Storage): void {
  const store = loadDraftStore(storage);
  let changed = false;
  if (store.dailyResume) {
    store.dailyResume = null;
    changed = true;
  }
  for (const [k, ex] of Object.entries(store.exercises)) {
    if (k.startsWith('practice-') || ex.route.includes('daily=1')) {
      delete store.exercises[k];
      changed = true;
    }
  }
  for (const [k, dm] of Object.entries(store.exams)) {
    if (dm.route.includes('daily=1')) {
      delete store.exams[k];
      changed = true;
    }
  }
  if (changed) saveDraftStore(store, storage);
}

export function clearResumeTarget(target: ResumeTarget, storage?: Storage): void {
  if (target.kind === 'daily') {
    clearDailyResume(storage);
  } else if (target.kind === 'exercise' && target.draftKey) {
    clearExerciseDraft(target.draftKey, storage);
  } else if (target.kind === 'exam' && target.draftKey) {
    clearExamDraft(target.draftKey, storage);
  }
}

function hasExamContent(draft: ExamDraft): boolean {
  if (draft.answers && Object.keys(draft.answers).length > 0) return true;
  if (draft.speakingResults && Object.keys(draft.speakingResults).length > 0) return true;
  if (draft.writingText && draft.writingText.trim().length > 0) return true;
  if (draft.writingChecked && Object.values(draft.writingChecked).some(Boolean)) return true;
  return false;
}

export function getLatestResumeTarget(today = getTodayKey(), storage?: Storage): ResumeTarget | null {
  const store = loadDraftStore(storage);
  const candidates: ResumeTarget[] = [];

  for (const ex of Object.values(store.exercises)) {
    if (ex.currentIndex > 0 && ex.queueIds.length > ex.currentIndex) {
      candidates.push({
        route: ex.route,
        labelEs: ex.labelEs,
        detailEs: `Pregunta ${ex.currentIndex + 1}/${ex.queueIds.length}`,
        updatedAt: ex.updatedAt,
        kind: 'exercise',
        draftKey: ex.key,
      });
    }
  }

  for (const dm of Object.values(store.exams)) {
    if (hasExamContent(dm)) {
      let detailEs = 'Sin entregar';
      if (dm.skill === 'writing') {
        const chars = (dm.writingText ?? '').replace(/\s+/g, '').length;
        detailEs = chars > 0 ? `${chars} caracteres escritos, sin entregar` : 'Borrador guardado';
      } else if (dm.skill === 'speaking') {
        detailEs = `${Object.keys(dm.speakingResults ?? {}).length} frases grabadas, sin entregar`;
      } else {
        detailEs = `${Object.keys(dm.answers ?? {}).length} respuestas marcadas, sin entregar`;
      }
      candidates.push({
        route: dm.route,
        labelEs: dm.labelEs,
        detailEs,
        updatedAt: dm.updatedAt,
        kind: 'exam',
        draftKey: dm.examId,
      });
    }
  }

  if (candidates.length > 0) {
    const isSameDay = (ts: number) => getTodayKey(new Date(ts)) === today;
    candidates.sort((a, b) => {
      const aToday = isSameDay(a.updatedAt) ? 1 : 0;
      const bToday = isSameDay(b.updatedAt) ? 1 : 0;
      if (aToday !== bToday) return bToday - aToday;
      return b.updatedAt - a.updatedAt;
    });
    return candidates[0];
  }

  if (store.dailyResume && store.dailyResume.date === today) {
    return {
      route: store.dailyResume.route,
      labelEs: store.dailyResume.labelEs,
      detailEs: 'Punto exacto de tu sesión diaria',
      updatedAt: store.dailyResume.updatedAt,
      kind: 'daily',
      draftKey: 'daily',
    };
  }

  return null;
}

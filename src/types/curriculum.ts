export type HskLevel = 'HSK0' | 'HSK1' | 'HSK2' | 'HSK3';

/**
 * full: ES + Pinyin + Hanzi
 * pinyin: Pinyin + Hanzi (sin traducción española inmediata)
 * hanzi: Solo Hanzi (inmersión)
 */
export type UiMode = 'full' | 'pinyin' | 'hanzi';

export type ScriptDisplayMode = 'both' | 'pinyin' | 'hanzi';

export interface VocabItem {
  id: string;
  hanzi: string;
  pinyin: string;
  toneNumbers: string;
  pos: string;
  classifier?: string;
  es: string;
  spanishPhoneticHint: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleEs: string;
}

export interface GrammarTable {
  headers: string[];
  rows: string[][];
}

export interface GrammarExample {
  hanzi: string;
  pinyin: string;
  es: string;
}

export interface GrammarPoint {
  id: string;
  titleEs: string;
  titleZh: string;
  explanationEs: string;
  contrastiveNoteEs: string;
  table?: GrammarTable;
  examples: GrammarExample[];
}

export interface DialogueLine {
  speaker: string;
  hanzi: string;
  pinyin: string;
  es: string;
}

export interface Dialogue {
  titleEs: string;
  titleZh: string;
  settingEs: string;
  lines: DialogueLine[];
  culturalNoteEs: string;
}

export interface MultipleChoiceExercise {
  id: string;
  type: 'multiple-choice';
  promptEs: string;
  promptHanzi?: string;
  promptPinyin?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanationEs: string;
}

export interface ListeningChoiceExercise {
  id: string;
  type: 'listening-choice';
  audioText: string;
  promptEs: string;
  options: string[];
  correctIndex: number;
  explanationEs: string;
}

export interface FillBlankExercise {
  id: string;
  type: 'fill-blank';
  sentenceWithBlank: string;
  sentencePinyin?: string;
  translationEs: string;
  acceptedHanzi: string[];
  acceptedPinyin: string[];
  wordBank?: string[];
  hintEs: string;
  explanationEs: string;
}

export interface WordOrderExercise {
  id: string;
  type: 'word-order';
  translationEs: string;
  words: string[];
  wordPinyins?: string[];
  explanationEs: string;
}

export interface MatchingExercise {
  id: string;
  type: 'matching';
  promptEs: string;
  pairs: { left: string; leftPinyin?: string; right: string; speakLeft?: boolean }[];
  explanationEs: string;
}

export interface DictationExercise {
  id: string;
  type: 'dictation';
  audioText: string;
  translationEs: string;
  acceptedHanzi: string[];
  acceptedPinyin: string[];
  hintEs: string;
  explanationEs: string;
}

export interface DialogueCompleteExercise {
  id: string;
  type: 'dialogue-complete';
  speakerA: string;
  lineAHanzi: string;
  lineAPinyin: string;
  lineAEs: string;
  promptEs: string;
  options: string[];
  correctIndex: number;
  explanationEs: string;
}

export interface SpeakingExercise {
  id: string;
  type: 'speaking';
  targetHanzi: string;
  targetPinyin: string;
  targetEs: string;
  phoneticTipEs: string;
  explanationEs: string;
}

export type Exercise =
  | MultipleChoiceExercise
  | ListeningChoiceExercise
  | FillBlankExercise
  | WordOrderExercise
  | MatchingExercise
  | DictationExercise
  | DialogueCompleteExercise
  | SpeakingExercise;

export interface Lesson {
  id: string;
  unitId: string;
  level: HskLevel;
  order: number;
  titleEs: string;
  titleZh: string;
  titlePinyin: string;
  summaryEs: string;
  estimatedMinutes: number;
  objectivesEs: string[];
  vocab: VocabItem[];
  grammar: GrammarPoint[];
  dialogue: Dialogue;
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  courseId: string;
  order: number;
  titleEs: string;
  titleZh: string;
  descriptionEs: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  subtitleEs: string;
  descriptionEs: string;
  accentColor: string;
  badgeBg: string;
  hoursEstimate: number;
  units: Unit[];
}

export interface SrsCard {
  id: string;
  vocabId: string;
  level: HskLevel;
  lessonId: string;
  hanzi: string;
  pinyin: string;
  es: string;
  classifier?: string;
  spanishPhoneticHint: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleEs: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  lastReviewedAt?: number;
  starred?: boolean;
}

export interface LessonProgress {
  lessonId: string;
  completedAt: number;
  bestScore: number;
  attempts: number;
  roundsCompleted?: number[];
  masteryLevel?: 0 | 1 | 2 | 3;
}

export interface MistakeEntry {
  id: string;
  lessonId: string;
  exerciseId: string;
  level: HskLevel;
  prompt: string;
  userAnswer: string;
  expectedAnswer: string;
  explanationEs: string;
  audioText?: string;
  count: number;
  lastSeenAt: number;
}

export interface TutorRubricCriterion {
  id: string;
  labelEs: string;
  labelZh: string;
}

export interface TutorSession {
  unitId: string;
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  estimatedMinutes: number;
  studentBriefEs: string;
  teacherBriefZh: string;
  usefulPhrases: { hanzi: string; pinyin: string; es: string }[];
  warmUpQuestions: { qHanzi: string; qPinyin: string; expectedHintEs: string; focusZh: string }[];
  roleplay: {
    scenarioEs: string;
    scenarioZh: string;
    studentRoleEs: string;
    teacherRoleZh: string;
    teacherPromptsZh: string[];
  };
  watchOutForSpanishLearnersZh: string[];
  realLifeChallengeEs: string;
  rubricCriteria: TutorRubricCriterion[];
}

export interface ExamReadingQuestion {
  id: string;
  titleEs: string;
  passageHanzi: string;
  passagePinyin: string;
  questionEs: string;
  options: string[];
  correctIndex: number;
  explanationEs: string;
}

export interface ExamWritingTask {
  promptEs: string;
  minChars: number;
  sampleAnswerHanzi: string;
  sampleAnswerPinyin: string;
  checklistEs: string[];
}

export interface LevelExam {
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  descriptionEs: string;
  passScore: number;
  durationMinutes: number;
  reading: ExamReadingQuestion[];
  listening: ListeningChoiceExercise[];
  useOfLanguage: (MultipleChoiceExercise | FillBlankExercise)[];
  writing: ExamWritingTask;
  oralPromptsForTeacherZh: string[];
}

export interface ExamSectionScores {
  reading: number;
  listening: number;
  useOfLanguage: number;
  writingUnits: number;
}

export interface ExamAttemptRecord {
  level: HskLevel;
  bestScore: number;
  lastScore: number;
  passed: boolean;
  attempts: number;
  lastAttemptAt: number;
  sectionScores: ExamSectionScores;
}

export interface TutorSessionRecord {
  unitId: string;
  checkedCriteria: Record<string, boolean>;
  teacherNote: string;
  validated: boolean;
  sessionsCount: number;
  lastPracticedAt: number;
}

export type DailySkillKey =
  | 'lesson'
  | 'listening'
  | 'speaking'
  | 'writing'
  | 'reading'
  | 'review'
  | 'practice';

export interface DailyActivityRecord {
  lesson: number;
  listening: number;
  speaking: number;
  writing: number;
  reading: number;
  review: number;
  practice: number;
  focusLessonId?: string;
  bonusClaimed?: boolean;
  skippedTasks?: DailySkillKey[];
  sessionsCompletedToday?: number;
  closedForToday?: boolean;
}

export type SkillExamSkill = 'listening' | 'speaking' | 'writing' | 'reading';

export interface SkillExamRecord {
  examId: string;
  skill: SkillExamSkill;
  level: HskLevel;
  bestScore: number;
  passed: boolean;
  attempts: number;
  lastAttemptAt: number;
}

export interface UserSettings {
  uiMode: UiMode;
  showPinyin: boolean;
  scriptMode?: ScriptDisplayMode;
  includeWriting?: boolean;
  speechRate: 0.7 | 1.0;
  preferredVoiceURI: string;
  dailyGoalXp: number;
  dailyMinutes?: 15 | 30 | 45;
  audioEngine?: 'native' | 'browser';
  soundEffects?: boolean;
}

export interface ProgressState {
  version: 1;
  completedLessons: Record<string, LessonProgress>;
  xp: number;
  dailyXpByDate: Record<string, number>;
  dailyActivityByDate?: Record<string, DailyActivityRecord>;
  streak: {
    current: number;
    longest: number;
    lastActiveDate: string | null;
  };
  srsCards: Record<string, SrsCard>;
  mistakes: Record<string, MistakeEntry>;
  starredVocabIds: string[];
  examResults: Partial<Record<HskLevel, ExamAttemptRecord>>;
  skillExamResults?: Record<string, SkillExamRecord>;
  tutorSessions: Record<string, TutorSessionRecord>;
  gameHighScores?: Record<string, number>;
  settings: UserSettings;
}

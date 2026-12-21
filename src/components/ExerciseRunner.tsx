import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Lightbulb,
  Trophy,
  Headphones,
  Flame,
  Star,
} from 'lucide-react';
import type { Exercise, HskLevel, ScriptDisplayMode, VocabItem } from '../types/curriculum';
import { ALL_LESSONS } from '../data/curriculum';
import { hasHanzi, resolveHanziPinyin } from '../utils/pinyinLookup';
import { checkChineseAnswer, deterministicShuffle } from '../utils/textMatch';
import { SpeakButton } from './SpeakButton';
import { PinyinToneBar } from './PinyinToneBar';
import { SpeakingWidget } from './SpeakingWidget';
import { speakChinese } from '../utils/speech';
import { playComboChime, playCorrectChime, playFanfare, playWrongThud } from '../utils/sfx';
import { useProgress } from '../context/ProgressContext';
import {
  clearExerciseDraft,
  clearExerciseDraftsByPrefix,
  getExerciseDraft,
  saveExerciseDraft,
} from '../utils/sessionDraft';

interface ExerciseRunnerProps {
  lessonId: string;
  level: HskLevel;
  exercises: Exercise[];
  lessonVocab?: VocabItem[];
  roundLabel?: string;
  requireMasteryScore?: number;
  draftRoute?: string;
  draftLabelEs?: string;
  dailyNextAction?: { label: string; onClick: () => void };
  onComplete: (firstTryScore: number, correctCount: number, totalCount: number) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
  onNextLesson?: () => void;
}

interface FeedbackState {
  isCorrect: boolean;
  toneWarning?: boolean;
  explanationEs: string;
  expected?: string;
  queuedRetry?: boolean;
}

const MAX_RETRIES_PER_ITEM = 2;

const TONE_VOWEL_IN_PARENS_RE = /\(([^)]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][^)]*)\)/;

export function ExerciseRunner({
  lessonId,
  level,
  exercises,
  lessonVocab,
  roundLabel,
  requireMasteryScore = 80,
  draftRoute,
  draftLabelEs,
  dailyNextAction,
  onComplete,
  onNextRound,
  nextRoundLabel,
  onNextLesson,
}: ExerciseRunnerProps) {
  const { addMistake, resolveExerciseMistake, state, patchSettings } = useProgress();
  const sfxEnabled = state.settings.soundEffects !== false;
  const scriptMode: ScriptDisplayMode =
    state.settings.scriptMode ?? (state.settings.showPinyin ? 'both' : 'hanzi');

  const [queue, setQueue] = useState<Exercise[]>(exercises);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [firstAttemptResults, setFirstAttemptResults] = useState<Record<string, boolean>>({});
  const [retryCounts, setRetryCounts] = useState<Record<string, number>>({});
  const [clearedRetries, setClearedRetries] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [hintStep, setHintStep] = useState<0 | 1 | 2>(0);
  const [hideDictationChips, setHideDictationChips] = useState(false);
  const [finished, setFinished] = useState(false);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const hydratedKeyRef = useRef<string | null>(null);

  // Per-exercise interactive states
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [matchLeft, setMatchLeft] = useState<number | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<number[]>([]);
  const [wrongPair, setWrongPair] = useState<[number, number] | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const exercise = queue[currentIndex];
  const isRetryItem = exercise ? (retryCounts[exercise.id] ?? 0) > 0 : false;
  const originalTotal = exercises.length;
  const resetKey = `${lessonId}::${roundLabel ?? ''}::${exercises[0]?.id ?? ''}`;

  useEffect(() => {
    const draft = getExerciseDraft(resetKey);
    const byId = new Map(exercises.map((ex) => [ex.id, ex]));
    const canRestore =
      Boolean(draftRoute) &&
      draft !== null &&
      draft.currentIndex > 0 &&
      draft.currentIndex < draft.queueIds.length &&
      draft.queueIds.every((id) => byId.has(id));

    if (canRestore && draft) {
      setQueue(draft.queueIds.map((id) => byId.get(id)!).filter(Boolean));
      setCurrentIndex(draft.currentIndex);
      setFirstAttemptResults(draft.firstAttemptResults ?? {});
      setRetryCounts(draft.retryCounts ?? {});
      setClearedRetries(draft.clearedRetries ?? 0);
      setCombo(draft.combo ?? 0);
      setMaxCombo(draft.maxCombo ?? 0);
      setRestoredNotice(true);
    } else {
      setQueue(exercises);
      setCurrentIndex(0);
      setFirstAttemptResults({});
      setRetryCounts({});
      setClearedRetries(0);
      setCombo(0);
      setMaxCombo(0);
      setRestoredNotice(false);
    }

    setFinished(false);
    setFeedback(null);
    setHintStep(0);
    setHideDictationChips(false);
    setSelectedOption(null);
    setTypedAnswer('');
    setSelectedWords([]);
    setMatchLeft(null);
    setMatchedPairs([]);
    setWrongPair(null);
    hydratedKeyRef.current = resetKey;
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!draftRoute || hydratedKeyRef.current !== resetKey) return;
    if (finished || currentIndex <= 0) return;
    saveExerciseDraft({
      key: resetKey,
      route: draftRoute,
      labelEs: draftLabelEs ?? roundLabel ?? 'Entrenamiento',
      queueIds: queue.map((q) => q.id),
      currentIndex,
      firstAttemptResults,
      retryCounts,
      clearedRetries,
      combo,
      maxCombo,
      updatedAt: Date.now(),
    });
  }, [
    resetKey,
    draftRoute,
    draftLabelEs,
    roundLabel,
    queue,
    currentIndex,
    firstAttemptResults,
    retryCounts,
    clearedRetries,
    combo,
    maxCombo,
    finished,
  ]);

  useEffect(() => {
    setFeedback(null);
    setHintStep(0);
    setHideDictationChips(false);
    setSelectedOption(null);
    setTypedAnswer('');
    setSelectedWords([]);
    setMatchLeft(null);
    setMatchedPairs([]);
    setWrongPair(null);
  }, [currentIndex]);

  const dictationChips = useMemo(() => {
    if (!exercise || exercise.type !== 'dictation') return [];
    const targetHanzi = exercise.acceptedHanzi[0] ?? exercise.audioText;
    const targetPinyin =
      exercise.acceptedPinyin[0] ?? resolveHanziPinyin(targetHanzi) ?? targetHanzi;
    const levelPool = ALL_LESSONS.filter((l) => l.level === level).flatMap((l) => l.vocab);
    const seenHanzi = new Set<string>([targetHanzi]);
    const seenPinyin = new Set<string>([targetPinyin.toLowerCase()]);
    const distractors: { hanzi: string; pinyin: string }[] = [];
    const appendFrom = (source: VocabItem[], seed: string) => {
      for (const v of deterministicShuffle(source, seed)) {
        if (distractors.length >= 3) break;
        if (!v.hanzi || seenHanzi.has(v.hanzi) || seenPinyin.has(v.pinyin.toLowerCase())) continue;
        seenHanzi.add(v.hanzi);
        seenPinyin.add(v.pinyin.toLowerCase());
        distractors.push({ hanzi: v.hanzi, pinyin: v.pinyin });
      }
    };
    appendFrom(lessonVocab ?? [], `${exercise.id}-dlv`);
    if (distractors.length < 3) {
      appendFrom(levelPool, `${exercise.id}-dcand`);
    }
    return deterministicShuffle(
      [{ hanzi: targetHanzi, pinyin: targetPinyin }, ...distractors],
      `${exercise.id}-dchips`
    );
  }, [exercise, lessonVocab, level]);

  const setMode = (mode: ScriptDisplayMode) => {
    patchSettings({ scriptMode: mode, showPinyin: mode !== 'hanzi' });
  };

  const renderScriptModeBar = () => (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="font-bold text-[#737C88] mr-1">Ver selector en:</span>
      {(
        [
          ['pinyin', 'Solo Pinyin'],
          ['both', 'Pinyin + 汉字'],
          ['hanzi', 'Solo 汉字'],
        ] as const
      ).map(([mode, label]) => (
        <button
          key={mode}
          type="button"
          onClick={() => setMode(mode)}
          className={`rounded-full border px-2.5 py-0.5 font-bold transition cursor-pointer ${
            scriptMode === mode
              ? 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]'
              : 'border-[#E8E1D5] bg-white text-[#5B6470] hover:border-[#C83E37]/40'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const renderChineseOption = (opt: string) => {
    if (!hasHanzi(opt)) return <span>{opt}</span>;
    const toneParenMatch = opt.match(TONE_VOWEL_IN_PARENS_RE);
    if (toneParenMatch) {
      if (scriptMode === 'pinyin') {
        return <span className="font-sans font-bold">{toneParenMatch[1]}</span>;
      }
      if (scriptMode === 'hanzi') {
        return <span className="hanzi-font">{opt.replace(TONE_VOWEL_IN_PARENS_RE, '').trim()}</span>;
      }
      return <span className="hanzi-font">{opt}</span>;
    }
    const py = resolveHanziPinyin(opt);
    if (!py) return <span className="hanzi-font">{opt}</span>;
    if (scriptMode === 'pinyin') {
      return <span className="font-sans font-bold">{py}</span>;
    }
    if (scriptMode === 'both') {
      return (
        <span className="flex flex-col leading-snug">
          <span className="hanzi-font font-bold">{opt}</span>
          <span className="font-sans text-[11px] font-semibold opacity-80">{py}</span>
        </span>
      );
    }
    return <span className="hanzi-font">{opt}</span>;
  };

  const shuffledWordIndices = useMemo(() => {
    if (!exercise || exercise.type !== 'word-order') return [];
    return deterministicShuffle(
      exercise.words.map((_, i) => i),
      `${exercise.id}-${currentIndex}`
    );
  }, [exercise, currentIndex]);

  const shuffledRightIndices = useMemo(() => {
    if (!exercise || exercise.type !== 'matching') return [];
    return deterministicShuffle(
      exercise.pairs.map((_, i) => i),
      `${exercise.id}-r-${currentIndex}`
    );
  }, [exercise, currentIndex]);

  const insertTone = (ch: string) => {
    const el = inputRef.current;
    if (!el) {
      setTypedAnswer((prev) => prev + ch);
      return;
    }
    const start = el.selectionStart ?? typedAnswer.length;
    const end = el.selectionEnd ?? typedAnswer.length;
    const next = typedAnswer.slice(0, start) + ch + typedAnswer.slice(end);
    setTypedAnswer(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    }, 0);
  };

  const commitResult = (
    isCorrect: boolean,
    explanationEs: string,
    expected?: string,
    userAnswer?: string,
    toneWarning = false
  ) => {
    if (!exercise || feedback) return;

    const alreadyRecorded = exercise.id in firstAttemptResults;
    if (!alreadyRecorded) {
      setFirstAttemptResults((prev) => ({ ...prev, [exercise.id]: isCorrect }));
    }

    let queuedRetry = false;
    if (isCorrect) {
      const nc = combo + 1;
      setCombo(nc);
      setMaxCombo((m) => Math.max(m, nc));
      if (isRetryItem) setClearedRetries((c) => c + 1);
      else resolveExerciseMistake(exercise.id);
      if (nc >= 3) playComboChime(nc, sfxEnabled);
      else playCorrectChime(sfxEnabled);
    } else {
      setCombo(0);
      playWrongThud(sfxEnabled);
      const count = retryCounts[exercise.id] ?? 0;
      if (count < MAX_RETRIES_PER_ITEM) {
        queuedRetry = true;
        setRetryCounts((prev) => ({ ...prev, [exercise.id]: count + 1 }));
        setQueue((prev) => [...prev, exercise]);
      }
      let prompt = 'Ejercicio';
      let audioText: string | undefined;
      if (exercise.type === 'multiple-choice') {
        prompt = exercise.promptEs;
        audioText = exercise.audioText;
      } else if (exercise.type === 'listening-choice') {
        prompt = `Audio: "${exercise.audioText}" — ${exercise.promptEs}`;
        audioText = exercise.audioText;
      } else if (exercise.type === 'fill-blank') {
        prompt = `${exercise.sentenceWithBlank} (${exercise.translationEs})`;
        audioText = exercise.acceptedHanzi[0];
      } else if (exercise.type === 'dictation') {
        prompt = `Dictado: "${exercise.translationEs}"`;
        audioText = exercise.audioText;
      } else if (exercise.type === 'word-order') {
        prompt = `Ordenar: "${exercise.translationEs}"`;
        audioText = exercise.words.join('');
      } else if (exercise.type === 'dialogue-complete') {
        prompt = `${exercise.lineAHanzi} (${exercise.lineAEs}) — ${exercise.promptEs}`;
        audioText = exercise.lineAHanzi;
      } else if (exercise.type === 'speaking') {
        prompt = `Pronunciar: "${exercise.targetEs}" (${exercise.targetHanzi})`;
        audioText = exercise.targetHanzi;
      }
      addMistake({
        lessonId,
        exerciseId: exercise.id,
        level,
        prompt,
        audioText,
        userAnswer: userAnswer ?? '(sin respuesta)',
        expectedAnswer: expected ?? '',
        explanationEs,
      });
    }

    setFeedback({ isCorrect, toneWarning, explanationEs, expected, queuedRetry });
  };

  const handleCheck = () => {
    if (!exercise || feedback) return;

    if (
      exercise.type === 'multiple-choice' ||
      exercise.type === 'listening-choice' ||
      exercise.type === 'dialogue-complete'
    ) {
      if (selectedOption === null) return;
      const ok = selectedOption === exercise.correctIndex;
      commitResult(
        ok,
        exercise.explanationEs,
        exercise.options[exercise.correctIndex],
        exercise.options[selectedOption]
      );
      if (exercise.type === 'listening-choice') {
        speakChinese(exercise.audioText, {
          rate: state.settings.speechRate,
          engine: state.settings.audioEngine ?? 'native',
        });
      }
      return;
    }

    if (exercise.type === 'fill-blank' || exercise.type === 'dictation') {
      if (!typedAnswer.trim()) return;
      const check = checkChineseAnswer(typedAnswer, exercise.acceptedHanzi, exercise.acceptedPinyin);
      commitResult(check.isCorrect, exercise.explanationEs, check.expected, typedAnswer, check.toneWarning);
      return;
    }

    if (exercise.type === 'word-order') {
      if (selectedWords.length !== exercise.words.length) return;
      const built = selectedWords.map((i) => exercise.words[i]).join('');
      const expected = exercise.words.join('');
      const check = checkChineseAnswer(built, [expected], []);
      commitResult(check.isCorrect, exercise.explanationEs, expected, built);
    }
  };

  const handleMatchRight = (rightIdx: number) => {
    if (!exercise || exercise.type !== 'matching' || matchLeft === null || matchedPairs.includes(rightIdx)) {
      return;
    }
    if (matchLeft === rightIdx) {
      playCorrectChime(sfxEnabled);
      const next = [...matchedPairs, rightIdx];
      setMatchedPairs(next);
      setMatchLeft(null);
      if (next.length === exercise.pairs.length) {
        commitResult(true, exercise.explanationEs);
      }
    } else {
      playWrongThud(sfxEnabled);
      setCombo(0);
      setWrongPair([matchLeft, rightIdx]);
      setTimeout(() => setWrongPair(null), 450);
      setMatchLeft(null);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      const correctCount = Object.values(firstAttemptResults).filter(Boolean).length;
      const score = originalTotal > 0 ? Math.round((correctCount / originalTotal) * 100) : 100;
      clearExerciseDraft(resetKey);
      clearExerciseDraftsByPrefix(`${lessonId}::`);
      setRestoredNotice(false);
      setFinished(true);
      playFanfare(sfxEnabled);
      onComplete(score, correctCount, originalTotal);
    }
  };

  const handleRestart = () => {
    clearExerciseDraft(resetKey);
    clearExerciseDraftsByPrefix(`${lessonId}::`);
    setRestoredNotice(false);
    setQueue(exercises);
    setCurrentIndex(0);
    setFirstAttemptResults({});
    setRetryCounts({});
    setClearedRetries(0);
    setCombo(0);
    setMaxCombo(0);
    setFinished(false);
  };

  if (finished) {
    const correctCount = Object.values(firstAttemptResults).filter(Boolean).length;
    const score = originalTotal > 0 ? Math.round((correctCount / originalTotal) * 100) : 100;
    const mastered = score >= requireMasteryScore;
    return (
      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-8 text-center shadow-sm animate-fade-in">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            mastered ? 'bg-[#FDF5E6] text-[#D4942A]' : 'bg-[#FCECE9] text-[#C83E37]'
          }`}
        >
          <Trophy size={34} />
        </div>
        <h3 className="mt-4 text-2xl font-extrabold text-[#1E242B]">
          {mastered ? '¡太棒了! Ronda dominada' : '¡Errores corregidos! Reintenta para la corona'}
        </h3>
        <p className="mt-2 text-sm text-[#5B6470]">
          {roundLabel ? `${roundLabel} · ` : ''}Precisión al primer intento:{' '}
          <span className={`font-extrabold ${mastered ? 'text-[#1F7A63]' : 'text-[#C83E37]'}`}>
            {score}%
          </span>{' '}
          ({correctCount}/{originalTotal})
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
          {mastered ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F0] px-4 py-1.5 text-[#1F7A63]">
              <Star size={14} className="fill-[#D4942A] text-[#D4942A]" /> Corona conseguida
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-4 py-1.5 text-[#9C6615]">
              Necesitas ≥{requireMasteryScore}% al primer intento
            </span>
          )}
          {clearedRetries > 0 && (
            <span className="rounded-full bg-[#FCECE9] px-3 py-1.5 text-[#9F2E28]">
              🔄 Fallos superados: {clearedRetries}
            </span>
          )}
          {maxCombo >= 3 && (
            <span className="rounded-full bg-[#FDF5E6] px-3 py-1.5 text-[#9C6615]">
              🔥 Mejor racha: {maxCombo}
            </span>
          )}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {dailyNextAction && (
            <button
              type="button"
              onClick={dailyNextAction.onClick}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1F7A63] px-6 text-sm font-extrabold text-white shadow-sm hover:bg-[#175B4A] cursor-pointer"
            >
              <span>{dailyNextAction.label}</span>
              <ArrowRight size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#E8E1D5] bg-white px-5 text-sm font-semibold text-[#1E242B] hover:bg-[#F3EEE5] cursor-pointer"
          >
            <RotateCcw size={16} />
            <span>{mastered ? 'Repasar otra vez' : 'Reintentar ≥80%'}</span>
          </button>
          {onNextRound && (
            <button
              type="button"
              onClick={onNextRound}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold shadow-sm cursor-pointer ${
                dailyNextAction
                  ? 'border border-[#C83E37] bg-white text-[#9F2E28] hover:bg-[#FCECE9]'
                  : 'bg-[#C83E37] text-white hover:bg-[#9F2E28]'
              }`}
            >
              <span>{nextRoundLabel ?? 'Siguiente ronda'}</span>
              <ArrowRight size={16} />
            </button>
          )}
          {!onNextRound && onNextLesson && !dailyNextAction && (
            <button
              type="button"
              onClick={onNextLesson}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C83E37] px-6 text-sm font-semibold text-white shadow-sm hover:bg-[#9F2E28] cursor-pointer"
            >
              <span>Siguiente lección</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!exercise) return null;

  const typeLabel: Record<Exercise['type'], string> = {
    'multiple-choice': 'Selección múltiple',
    'listening-choice': 'Comprensión auditiva',
    'fill-blank': 'Completar hueco',
    'word-order': 'Ordenar frase',
    matching: 'Emparejar',
    dictation: 'Dictado',
    'dialogue-complete': 'Completar diálogo',
    speaking: 'Pronunciación',
  };

  const canCheck =
    exercise.type === 'multiple-choice' ||
    exercise.type === 'listening-choice' ||
    exercise.type === 'dialogue-complete'
      ? selectedOption !== null
      : exercise.type === 'fill-blank' || exercise.type === 'dictation'
        ? typedAnswer.trim().length > 0
        : exercise.type === 'word-order'
          ? selectedWords.length === exercise.words.length
          : false;

  const isManyOptions =
    (exercise.type === 'multiple-choice' || exercise.type === 'listening-choice') &&
    exercise.options.length > 4;

  const progressPct = Math.round(((currentIndex + (feedback ? 1 : 0)) / queue.length) * 100);

  return (
    <div className="space-y-4 animate-fade-in">
      {restoredNotice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6] px-4 py-2 text-xs font-bold text-[#7D5310]">
          <span>💾 Progreso restaurado automáticamente (pregunta {currentIndex + 1}/{queue.length})</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleRestart} className="underline hover:text-[#9F2E28] cursor-pointer">
              Empezar de cero
            </button>
            <button
              type="button"
              onClick={() => setRestoredNotice(false)}
              className="rounded-full bg-white px-2.5 py-0.5 text-[11px] border border-[#F2E0BC] cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {roundLabel && (
            <span className="rounded-full bg-[#1E242B] px-3 py-1 text-[11px] font-bold text-white">
              {roundLabel}
            </span>
          )}
          <span className="rounded-full bg-[#F3EEE5] px-3 py-1 text-xs font-bold text-[#5B6470]">
            {typeLabel[exercise.type]}
          </span>
          {isRetryItem && (
            <span className="rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-extrabold text-[#9F2E28]">
              🔄 Repaso de error
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-2.5 py-1 text-xs font-extrabold text-[#9C6615] border border-[#F2E0BC]">
              <Flame size={13} className="text-[#D4942A]" />
              <span>{combo} seguidas</span>
            </span>
          )}
          <span className="text-xs font-bold text-[#5B6470]">
            {currentIndex + 1} / {queue.length}
          </span>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAE2D6]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isRetryItem ? 'bg-[#D4942A]' : 'bg-[#C83E37]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 shadow-xs space-y-5">
        {exercise.type === 'multiple-choice' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-base sm:text-lg font-extrabold text-[#1E242B]">
                  {exercise.promptEs}
                </p>
                {exercise.promptHanzi && scriptMode === 'pinyin' ? (
                  <p className="text-xl font-extrabold text-[#C83E37]">
                    {exercise.promptPinyin ?? resolveHanziPinyin(exercise.promptHanzi) ?? exercise.promptHanzi}
                  </p>
                ) : (
                  <>
                    {exercise.promptHanzi && (
                      <p className="hanzi-font text-2xl font-extrabold text-[#C83E37]">
                        {exercise.promptHanzi}
                      </p>
                    )}
                    {exercise.promptPinyin && scriptMode === 'both' && (
                      <p className="text-sm font-semibold text-[#5B6470]">{exercise.promptPinyin}</p>
                    )}
                  </>
                )}
              </div>
              {exercise.audioText && <SpeakButton text={exercise.audioText} showSlow label="Audio" />}
            </div>

            {exercise.options.some((opt) => hasHanzi(opt)) && renderScriptModeBar()}

            <div className={`grid gap-2.5 ${isManyOptions ? 'sm:grid-cols-3 grid-cols-2' : 'sm:grid-cols-2'}`}>
              {exercise.options.map((opt, idx) => {
                const picked = selectedOption === idx;
                let cls = 'border-[#E8E1D5] bg-[#FAF8F4] text-[#1E242B] hover:border-[#C83E37]';
                if (feedback) {
                  if (idx === exercise.correctIndex) cls = 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]';
                  else if (picked) cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]';
                  else cls = 'border-[#E8E1D5] bg-white/60 text-[#8A929E]';
                } else if (picked) {
                  cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28] ring-2 ring-[#C83E37]/20';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(idx)}
                    className={`rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {renderChineseOption(opt)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {exercise.type === 'listening-choice' && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#C9D7EB] bg-[#F4F7FC] p-6 text-center">
              <Headphones size={28} className="text-[#3B527B]" />
              <p className="text-sm font-bold text-[#2A3F63]">{exercise.promptEs}</p>
              <SpeakButton text={exercise.audioText} variant="solid" size="lg" showSlow label="Reproducir audio" />
            </div>
            <div className={`grid gap-2.5 ${isManyOptions ? 'sm:grid-cols-3 grid-cols-2' : 'sm:grid-cols-2'}`}>
              {exercise.options.map((opt, idx) => {
                const picked = selectedOption === idx;
                let cls = 'border-[#E8E1D5] bg-[#FAF8F4] text-[#1E242B] hover:border-[#3B527B]';
                if (feedback) {
                  if (idx === exercise.correctIndex) cls = 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]';
                  else if (picked) cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]';
                  else cls = 'border-[#E8E1D5] bg-white/60 text-[#8A929E]';
                } else if (picked) {
                  cls = 'border-[#3B527B] bg-[#EBF0F7] text-[#2A3F63] ring-2 ring-[#3B527B]/20';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(idx)}
                    className={`rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {exercise.type === 'dialogue-complete' && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#737C88]">{exercise.speakerA}</p>
                {scriptMode === 'pinyin' ? (
                  <p className="mt-0.5 text-xl font-extrabold text-[#1E242B]">
                    {exercise.lineAPinyin || resolveHanziPinyin(exercise.lineAHanzi) || exercise.lineAHanzi}
                  </p>
                ) : (
                  <>
                    <p className="hanzi-font mt-0.5 text-xl font-extrabold text-[#1E242B]">{exercise.lineAHanzi}</p>
                    {scriptMode === 'both' && (
                      <p className="text-xs font-semibold text-[#C83E37]">{exercise.lineAPinyin}</p>
                    )}
                  </>
                )}
                <p className="mt-1 text-xs text-[#5B6470]">{exercise.lineAEs}</p>
              </div>
              <SpeakButton text={exercise.lineAHanzi} showSlow size="sm" />
            </div>
            {renderScriptModeBar()}
            <p className="text-sm font-bold text-[#1E242B]">{exercise.promptEs}</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {exercise.options.map((opt, idx) => {
                const picked = selectedOption === idx;
                let cls = 'border-[#E8E1D5] bg-[#FAF8F4] text-[#1E242B] hover:border-[#C83E37]';
                if (feedback) {
                  if (idx === exercise.correctIndex) cls = 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]';
                  else if (picked) cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]';
                  else cls = 'border-[#E8E1D5] bg-white/60 text-[#8A929E]';
                } else if (picked) {
                  cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28] ring-2 ring-[#C83E37]/20';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(idx)}
                    className={`rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {renderChineseOption(opt)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(exercise.type === 'fill-blank' || exercise.type === 'dictation') && (
          <div className="space-y-4">
            {exercise.type === 'fill-blank' ? (
              <div className="rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 space-y-1">
                {scriptMode === 'pinyin' ? (
                  <p className="text-xl font-extrabold text-[#1E242B]">
                    {exercise.sentencePinyin ??
                      resolveHanziPinyin(exercise.sentenceWithBlank) ??
                      exercise.sentenceWithBlank}
                  </p>
                ) : (
                  <>
                    <p className="hanzi-font text-2xl font-extrabold text-[#1E242B]">{exercise.sentenceWithBlank}</p>
                    {scriptMode === 'both' && (exercise.sentencePinyin || resolveHanziPinyin(exercise.sentenceWithBlank)) && (
                      <p className="text-xs font-semibold text-[#C83E37]">
                        {exercise.sentencePinyin ?? resolveHanziPinyin(exercise.sentenceWithBlank)}
                      </p>
                    )}
                  </>
                )}
                <p className="text-xs text-[#5B6470]">{exercise.translationEs}</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#C9D7EB] bg-[#F4F7FC] p-5 text-center">
                <p className="text-xs font-bold text-[#2A3F63]">
                  Escucha y <strong>elige la ficha en Pinyin</strong> (o escribe pinyin sin tildes, ej. <code>xiexie</code>). No hace falta teclado chino.
                </p>
                <SpeakButton text={exercise.audioText} variant="solid" size="lg" showSlow label="Escuchar dictado" />
                <p className="text-xs text-[#5B6470]">Significado: {exercise.translationEs}</p>
              </div>
            )}

            {renderScriptModeBar()}

            {exercise.type === 'fill-blank' && exercise.wordBank && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#5B6470]">
                  Elige en el selector (en Pinyin o caracteres) o escribe abajo en pinyin simple:
                </p>
                <div className="flex flex-wrap gap-2">
                  {exercise.wordBank.map((w) => {
                    const chipPinyin = exercise.acceptedHanzi.includes(w)
                      ? (exercise.acceptedPinyin[0] ?? resolveHanziPinyin(w))
                      : resolveHanziPinyin(w);
                    const valueToPick = scriptMode === 'pinyin' && chipPinyin ? chipPinyin : w;
                    const active = typedAnswer === w || (Boolean(chipPinyin) && typedAnswer === chipPinyin);
                    return (
                      <button
                        key={w}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() => setTypedAnswer(valueToPick)}
                        className={`rounded-2xl border px-4 py-2 text-left transition cursor-pointer disabled:cursor-default ${
                          active
                            ? 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28] ring-2 ring-[#C83E37]/20'
                            : 'border-[#E8E1D5] bg-white text-[#1E242B] hover:border-[#C83E37]'
                        }`}
                      >
                        {scriptMode === 'pinyin' ? (
                          <span className="font-sans text-sm font-extrabold">{chipPinyin ?? w}</span>
                        ) : scriptMode === 'both' && chipPinyin ? (
                          <span className="flex flex-col leading-tight">
                            <span className="font-sans text-xs font-extrabold text-[#C83E37]">{chipPinyin}</span>
                            <span className="hanzi-font text-base font-bold">{w}</span>
                          </span>
                        ) : (
                          <span className="hanzi-font text-base font-bold">{w}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {exercise.type === 'dictation' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5B6470]">
                    {hideDictationChips
                      ? 'Modo escritura libre en pinyin:'
                      : 'Selector rápido (pulsa en Pinyin o caracteres):'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setHideDictationChips((h) => !h)}
                    className="text-[11px] font-bold text-[#3B527B] hover:underline cursor-pointer"
                  >
                    {hideDictationChips ? 'Mostrar fichas en Pinyin' : 'Ocultar fichas (escribir a mano)'}
                  </button>
                </div>
                {!hideDictationChips && (
                  <div className="grid grid-cols-2 gap-2">
                    {dictationChips.map((chip) => {
                      const valueToPick = scriptMode === 'pinyin' ? chip.pinyin : chip.hanzi;
                      const active = typedAnswer === chip.hanzi || typedAnswer === chip.pinyin;
                      return (
                        <button
                          key={chip.hanzi}
                          type="button"
                          disabled={Boolean(feedback)}
                          onClick={() => setTypedAnswer(valueToPick)}
                          className={`rounded-2xl border px-4 py-2.5 text-left transition cursor-pointer disabled:cursor-default ${
                            active
                              ? 'border-[#3B527B] bg-[#EBF0F7] text-[#2A3F63] ring-2 ring-[#3B527B]/20'
                              : 'border-[#E8E1D5] bg-white text-[#1E242B] hover:border-[#3B527B]'
                          }`}
                        >
                          {scriptMode === 'pinyin' ? (
                            <span className="font-sans text-sm font-extrabold">{chip.pinyin}</span>
                          ) : scriptMode === 'both' ? (
                            <span className="flex flex-col leading-tight">
                              <span className="font-sans text-xs font-extrabold text-[#C83E37]">{chip.pinyin}</span>
                              <span className="hanzi-font text-base font-bold">{chip.hanzi}</span>
                            </span>
                          ) : (
                            <span className="hanzi-font text-base font-bold">{chip.hanzi}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <PinyinToneBar onInsert={insertTone} />

            <input
              ref={inputRef}
              type="text"
              disabled={Boolean(feedback)}
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canCheck && !feedback) handleCheck();
              }}
              placeholder="O escribe en pinyin simple sin tildes (ej. duibuqi)..."
              className="w-full rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] px-4 py-3 text-base font-bold text-[#1E242B] outline-none focus:border-[#C83E37] focus:bg-white"
            />

            <div className="flex flex-wrap items-center gap-3">
              {hintStep === 0 && (
                <button
                  type="button"
                  onClick={() => setHintStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7D5310] hover:underline cursor-pointer"
                >
                  <Lightbulb size={13} />
                  <span>Ver pista</span>
                </button>
              )}
              {hintStep >= 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-3 py-1 text-xs font-semibold text-[#7D5310] border border-[#F2E0BC]">
                  <Lightbulb size={13} /> Pista: {exercise.hintEs}
                </span>
              )}
              {hintStep === 1 && exercise.acceptedPinyin[0] && (
                <button
                  type="button"
                  onClick={() => setHintStep(2)}
                  className="text-xs font-bold text-[#C83E37] hover:underline cursor-pointer"
                >
                  Ver pista de Pinyin
                </button>
              )}
              {hintStep >= 2 && exercise.acceptedPinyin[0] && (
                <span className="rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-extrabold text-[#9F2E28] border border-[#F2C6BF]">
                  Pinyin: {exercise.acceptedPinyin[0]}
                </span>
              )}
            </div>
          </div>
        )}

        {exercise.type === 'word-order' && (
          <div className="space-y-4">
            <p className="text-sm font-bold text-[#5B6470]">Ordena las fichas para decir: <strong className="text-[#1E242B]">{exercise.translationEs}</strong></p>
            {renderScriptModeBar()}

            <div className="min-h-14 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-[#E8E1D5] bg-[#FAF8F4] p-3">
              {selectedWords.length === 0 && (
                <span className="text-xs text-[#8A929E]">Pulsa las piezas abajo en el orden correcto…</span>
              )}
              {selectedWords.map((wordIdx) => {
                const rawWord = exercise.words[wordIdx];
                const py = exercise.wordPinyins?.[wordIdx] ?? resolveHanziPinyin(rawWord);
                return (
                  <button
                    key={`sel-${wordIdx}`}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedWords((prev) => prev.filter((i) => i !== wordIdx))}
                    className="rounded-xl bg-[#1E242B] px-3.5 py-2 text-left text-white cursor-pointer"
                  >
                    {scriptMode === 'pinyin' && py ? (
                      <span className="font-sans text-sm font-bold">{py}</span>
                    ) : scriptMode === 'both' && py ? (
                      <span className="flex flex-col leading-tight">
                        <span className="font-sans text-[10px] text-white/80">{py}</span>
                        <span className="hanzi-font text-base font-bold">{rawWord}</span>
                      </span>
                    ) : (
                      <span className="hanzi-font text-base font-bold">{rawWord}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              {shuffledWordIndices.map((wordIdx) => {
                const used = selectedWords.includes(wordIdx);
                const rawWord = exercise.words[wordIdx];
                const py = exercise.wordPinyins?.[wordIdx] ?? resolveHanziPinyin(rawWord);
                return (
                  <button
                    key={`pool-${wordIdx}`}
                    type="button"
                    disabled={used || Boolean(feedback)}
                    onClick={() => setSelectedWords((prev) => [...prev, wordIdx])}
                    className={`rounded-xl border px-3.5 py-2 text-left transition cursor-pointer ${
                      used
                        ? 'border-transparent bg-[#EAE2D6] text-transparent cursor-default'
                        : 'border-[#E8E1D5] bg-white text-[#1E242B] hover:border-[#C83E37]'
                    }`}
                  >
                    {scriptMode === 'pinyin' && py ? (
                      <span className="font-sans text-sm font-bold">{py}</span>
                    ) : (
                      <>
                        <span className="hanzi-font block text-base font-bold">{rawWord}</span>
                        {py && scriptMode === 'both' && (
                          <span className="block text-[10px] text-[#737C88]">{py}</span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {exercise.type === 'matching' && (
          <div className="space-y-4">
            <p className="text-sm font-bold text-[#1E242B]">{exercise.promptEs}</p>
            {renderScriptModeBar()}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2.5">
                {exercise.pairs.map((p, idx) => {
                  const done = matchedPairs.includes(idx);
                  const active = matchLeft === idx;
                  const wrong = wrongPair?.[0] === idx;
                  const leftPy = p.leftPinyin ?? resolveHanziPinyin(p.left);
                  return (
                    <button
                      key={`l-${idx}`}
                      type="button"
                      disabled={done}
                      onClick={() => {
                        setMatchLeft(idx);
                        if (p.speakLeft) speakChinese(p.left, { rate: state.settings.speechRate });
                      }}
                      className={`w-full rounded-2xl border px-3.5 py-3 text-left transition cursor-pointer ${
                        done
                          ? 'border-[#B8DCCB] bg-[#E6F4F0] text-[#1F7A63] opacity-70'
                          : wrong
                            ? 'border-[#C83E37] bg-[#FCECE9]'
                            : active
                              ? 'border-[#C83E37] bg-[#FCECE9] ring-2 ring-[#C83E37]/20'
                              : 'border-[#E8E1D5] bg-[#FAF8F4] hover:border-[#C83E37]'
                      }`}
                    >
                      {scriptMode === 'pinyin' && leftPy ? (
                        <span className="font-sans block text-sm font-extrabold">{leftPy}</span>
                      ) : (
                        <>
                          <span className="hanzi-font block text-base font-extrabold">{p.left}</span>
                          {leftPy && scriptMode === 'both' && (
                            <span className="block text-[11px] text-[#737C88]">{leftPy}</span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2.5">
                {shuffledRightIndices.map((rIdx) => {
                  const done = matchedPairs.includes(rIdx);
                  const wrong = wrongPair?.[1] === rIdx;
                  return (
                    <button
                      key={`r-${rIdx}`}
                      type="button"
                      disabled={done}
                      onClick={() => handleMatchRight(rIdx)}
                      className={`w-full h-full min-h-[54px] rounded-2xl border px-3.5 py-3 text-left text-xs sm:text-sm font-bold transition cursor-pointer ${
                        done
                          ? 'border-[#B8DCCB] bg-[#E6F4F0] text-[#1F7A63] opacity-70'
                          : wrong
                            ? 'border-[#C83E37] bg-[#FCECE9]'
                            : 'border-[#E8E1D5] bg-white hover:border-[#1F7A63]'
                      }`}
                    >
                      {renderChineseOption(exercise.pairs[rIdx].right)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {exercise.type === 'speaking' && (
          <SpeakingWidget
            targetHanzi={exercise.targetHanzi}
            targetPinyin={exercise.targetPinyin}
            targetEs={exercise.targetEs}
            phoneticTipEs={exercise.phoneticTipEs}
            onResult={(ok) => {
              if (!feedback) {
                commitResult(ok, exercise.explanationEs, exercise.targetHanzi);
              }
            }}
          />
        )}

        {/* Action & Feedback */}
        {!feedback && exercise.type !== 'matching' && exercise.type !== 'speaking' && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheck}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C83E37] px-7 text-sm font-bold text-white shadow-sm hover:bg-[#9F2E28] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Comprobar
            </button>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 animate-fade-in ${
              feedback.isCorrect
                ? 'border-[#B8DCCB] bg-[#E6F4F0] text-[#1F7A63]'
                : 'border-[#F2C6BF] bg-[#FCECE9] text-[#9F2E28]'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-sm font-extrabold">
                {feedback.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <span>
                  {feedback.isCorrect
                    ? feedback.toneWarning
                      ? '¡Correcto! (Ojo con los tonos)'
                      : '¡Correcto! 很好！'
                    : 'No pasa nada — la repasaremos al final'}
                </span>
              </div>
              {feedback.expected && (!feedback.isCorrect || feedback.toneWarning) && (
                <p className="hanzi-font text-xs font-bold">Respuesta esperada: {feedback.expected}</p>
              )}
              <p className="text-xs opacity-90">{feedback.explanationEs}</p>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1E242B] px-5 text-xs font-bold text-white cursor-pointer"
            >
              <span>{currentIndex + 1 < queue.length ? 'Siguiente' : 'Ver resultado'}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

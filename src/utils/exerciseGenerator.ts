import { ALL_LESSONS } from '../data/curriculum';
import { ALL_VOCAB_BANK_ITEMS } from '../data/vocabBank';
import type {
  Exercise,
  HskLevel,
  Lesson,
  ListeningChoiceExercise,
  MultipleChoiceExercise,
  ProgressState,
} from '../types/curriculum';
import { deterministicShuffle } from './textMatch';
import { isCardDue } from './srs';

interface PoolWord {
  id: string;
  hanzi: string;
  pinyin: string;
  es: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleEs: string;
  level: HskLevel;
}

function getDistractorPool(level: HskLevel): PoolWord[] {
  const fromLessons: PoolWord[] = ALL_LESSONS.flatMap((l) =>
    l.vocab.map((v) => ({
      id: v.id,
      hanzi: v.hanzi,
      pinyin: v.pinyin,
      es: v.es,
      exampleHanzi: v.exampleHanzi,
      examplePinyin: v.examplePinyin,
      exampleEs: v.exampleEs,
      level: l.level,
    }))
  );
  const fromBank: PoolWord[] = ALL_VOCAB_BANK_ITEMS.map((b) => ({
    id: b.id,
    hanzi: b.hanzi,
    pinyin: b.pinyin,
    es: b.es,
    exampleHanzi: b.exampleHanzi,
    examplePinyin: b.examplePinyin,
    exampleEs: b.exampleEs,
    level: b.level,
  }));

  const combined = [...fromLessons, ...fromBank];
  const sameLevel = combined.filter((w) => w.level === level);
  return sameLevel.length >= 12 ? sameLevel : combined;
}

function pickDistractors(target: PoolWord, pool: PoolWord[], count: number, seed: string): PoolWord[] {
  const filtered = pool.filter((w) => w.hanzi !== target.hanzi && w.es !== target.es);
  return deterministicShuffle(filtered, seed).slice(0, count);
}

function buildSixChoiceMc(target: PoolWord, pool: PoolWord[], seed: string): MultipleChoiceExercise {
  const distractors = pickDistractors(target, pool, 5, seed);
  const opts = deterministicShuffle([target, ...distractors], `${seed}-opts`);
  const correctIndex = opts.findIndex((o) => o.hanzi === target.hanzi);
  return {
    id: `gen-mc-${target.id}-${seed}`,
    type: 'multiple-choice',
    promptEs: `¿Qué significa "${target.hanzi}" (${target.pinyin})?`,
    promptHanzi: target.hanzi,
    promptPinyin: target.pinyin,
    audioText: target.hanzi,
    options: opts.map((o) => o.es),
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
    explanationEs: `${target.hanzi} (${target.pinyin}) = ${target.es}. Ej: ${target.exampleHanzi}`,
  };
}

function buildListeningSixChoice(target: PoolWord, pool: PoolWord[], seed: string): ListeningChoiceExercise {
  const distractors = pickDistractors(target, pool, 5, seed);
  const opts = deterministicShuffle([target, ...distractors], `${seed}-opts`);
  const correctIndex = opts.findIndex((o) => o.hanzi === target.hanzi);
  return {
    id: `gen-lst-${target.id}-${seed}`,
    type: 'listening-choice',
    audioText: target.hanzi,
    promptEs: 'Escucha el audio nativo y elige el significado correcto:',
    options: opts.map((o) => o.es),
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
    explanationEs: `Escuchaste: ${target.hanzi} (${target.pinyin}) = ${target.es}.`,
  };
}

/**
 * Generates 3 progressive rounds per lesson:
 * Round 1: Vocab recall + listening + matching (6 options)
 * Round 2: Grammar + word-order + dialogue completion
 * Round 3: Dictation + speaking + spiral review from prior lessons
 */
export function buildLessonRound(lesson: Lesson, round: 1 | 2 | 3, seed = '0'): Exercise[] {
  const pool = getDistractorPool(lesson.level);
  const vocabWords: PoolWord[] = lesson.vocab.map((v) => ({
    id: v.id,
    hanzi: v.hanzi,
    pinyin: v.pinyin,
    es: v.es,
    exampleHanzi: v.exampleHanzi,
    examplePinyin: v.examplePinyin,
    exampleEs: v.exampleEs,
    level: lesson.level,
  }));

  if (round === 1) {
    const shuffled = deterministicShuffle(vocabWords, `${lesson.id}-r1-${seed}`);
    const mcs = shuffled.slice(0, 3).map((w, i) => buildSixChoiceMc(w, pool, `${lesson.id}-r1m-${i}-${seed}`));
    const lsts = shuffled.slice(3, 6).map((w, i) => buildListeningSixChoice(w, pool, `${lesson.id}-r1l-${i}-${seed}`));
    const matchEx = lesson.exercises.find((e) => e.type === 'matching');
    const fbEx = lesson.exercises.find((e) => e.type === 'fill-blank');
    return [...mcs, ...lsts, ...(matchEx ? [matchEx] : []), ...(fbEx ? [fbEx] : [])].slice(0, 8);
  }

  if (round === 2) {
    const core = lesson.exercises.filter(
      (e) =>
        e.type === 'multiple-choice' ||
        e.type === 'word-order' ||
        e.type === 'dialogue-complete' ||
        e.type === 'fill-blank'
    );
    const extras = vocabWords
      .slice(0, 3)
      .map((w, i) => buildSixChoiceMc(w, pool, `${lesson.id}-r2m-${i}-${seed}`));
    const combined = [...core, ...extras];
    return deterministicShuffle(combined, `${lesson.id}-r2-${seed}`).slice(0, 8);
  }

  // Round 3: Active output + spiral review from previous lesson
  const lessonIdx = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLessons = lessonIdx > 0 ? ALL_LESSONS.slice(Math.max(0, lessonIdx - 2), lessonIdx) : [];
  const spiralPool: PoolWord[] = prevLessons.flatMap((pl) =>
    pl.vocab.map((v) => ({
      id: v.id,
      hanzi: v.hanzi,
      pinyin: v.pinyin,
      es: v.es,
      exampleHanzi: v.exampleHanzi,
      examplePinyin: v.examplePinyin,
      exampleEs: v.exampleEs,
      level: pl.level,
    }))
  );

  const outputEx = lesson.exercises.filter(
    (e) => e.type === 'dictation' || e.type === 'speaking' || e.type === 'fill-blank' || e.type === 'listening-choice'
  );
  const spiralEx =
    spiralPool.length > 0
      ? deterministicShuffle(spiralPool, `${lesson.id}-sp-${seed}`)
          .slice(0, 2)
          .map((w, i) => buildListeningSixChoice(w, pool, `${lesson.id}-sp-${i}-${seed}`))
      : [];
  const extraMc = vocabWords
    .slice(4, 6)
    .map((w, i) => buildSixChoiceMc(w, pool, `${lesson.id}-r3-${i}-${seed}`));

  return [...outputEx, ...spiralEx, ...extraMc].slice(0, 8);
}

export function buildAdaptiveCoursePractice(
  level: HskLevel,
  state: ProgressState,
  count = 15
): Exercise[] {
  const levelLessons = ALL_LESSONS.filter((l) => l.level === level);
  const distractorPool = getDistractorPool(level);
  const seed = String(Date.now());

  const srsLessonIds = new Set(Object.values(state.srsCards).map((c) => c.lessonId));
  const matchedStudied = levelLessons.filter(
    (l) => Boolean(state.completedLessons[l.id]) || srsLessonIds.has(l.id)
  );
  const studiedLessons = matchedStudied.length > 0 ? matchedStudied : levelLessons.slice(0, 1);

  const studiedVocabPool: PoolWord[] = studiedLessons.flatMap((l) =>
    l.vocab.map((v) => ({
      id: v.id,
      hanzi: v.hanzi,
      pinyin: v.pinyin,
      es: v.es,
      exampleHanzi: v.exampleHanzi,
      examplePinyin: v.examplePinyin,
      exampleEs: v.exampleEs,
      level: l.level,
    }))
  );

  const result: Exercise[] = [];
  const usedIds = new Set<string>();
  const pushUnique = (ex: Exercise) => {
    let finalEx = ex;
    if (usedIds.has(finalEx.id)) {
      finalEx = { ...ex, id: `${ex.id}-u${result.length}` };
    }
    usedIds.add(finalEx.id);
    result.push(finalEx);
  };

  // 1. Prioritize due SRS cards from this level (only studied cards exist in srsCards)
  const dueCards = Object.values(state.srsCards).filter((c) => c.level === level && isCardDue(c));
  for (const card of dueCards.slice(0, 4)) {
    const w: PoolWord = {
      id: card.id,
      hanzi: card.hanzi,
      pinyin: card.pinyin,
      es: card.es,
      exampleHanzi: card.exampleHanzi,
      examplePinyin: card.examplePinyin,
      exampleEs: card.exampleEs,
      level: card.level,
    };
    pushUnique(buildListeningSixChoice(w, distractorPool, `${seed}-due-${card.id}-${result.length}`));
  }

  // 2. Mix real exercises strictly from studied lessons (fallback: Lesson 1 only)
  const lessonExs = deterministicShuffle(
    studiedLessons.flatMap((l) => l.exercises),
    `${seed}-ex`
  );
  for (const ex of lessonExs) {
    if (result.length >= count - 3) break;
    pushUnique(ex);
  }

  // 3. Fill remaining with 6-choice recall strictly from studied vocab
  const extraWords = deterministicShuffle(
    studiedVocabPool.length > 0 ? studiedVocabPool : distractorPool.slice(0, 8),
    `${seed}-wp`
  );
  let idx = 0;
  while (result.length < count && extraWords.length > 0) {
    const w = extraWords[idx % extraWords.length];
    idx += 1;
    pushUnique(
      idx % 2 === 0
        ? buildSixChoiceMc(w, distractorPool, `${seed}-w-${idx}`)
        : buildListeningSixChoice(w, distractorPool, `${seed}-l-${idx}`)
    );
  }

  return result.slice(0, count);
}

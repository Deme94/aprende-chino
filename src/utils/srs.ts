import type { HskLevel, SrsCard, VocabItem } from '../types/curriculum';

export type SrsQuality = 0 | 3 | 4 | 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export function createSrsCard(
  vocab: VocabItem,
  lessonId: string,
  level: HskLevel,
  now = Date.now(),
  starred = false
): SrsCard {
  return {
    id: vocab.id,
    vocabId: vocab.id,
    level,
    lessonId,
    hanzi: vocab.hanzi,
    pinyin: vocab.pinyin,
    es: vocab.es,
    classifier: vocab.classifier,
    spanishPhoneticHint: vocab.spanishPhoneticHint,
    exampleHanzi: vocab.exampleHanzi,
    examplePinyin: vocab.examplePinyin,
    exampleEs: vocab.exampleEs,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now,
    starred,
  };
}

export function reviewSrsCard(card: SrsCard, quality: SrsQuality, now = Date.now()): SrsCard {
  let { repetitions, intervalDays, easeFactor } = card;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    return {
      ...card,
      repetitions,
      intervalDays,
      easeFactor,
      lastReviewedAt: now,
      dueAt: now + 10 * 60 * 1000,
    };
  }

  if (repetitions === 0) {
    intervalDays = 1;
  } else if (repetitions === 1) {
    intervalDays = 6;
  } else {
    intervalDays = Math.round(intervalDays * easeFactor);
  }

  if (quality === 3) {
    intervalDays = Math.max(1, Math.round(intervalDays * 0.8));
  } else if (quality === 5) {
    intervalDays = Math.round(intervalDays * 1.3);
  }

  repetitions += 1;
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(1.3, Number((easeFactor + delta).toFixed(2)));

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    lastReviewedAt: now,
    dueAt: now + intervalDays * DAY_MS,
  };
}

export function isCardDue(card: SrsCard, now = Date.now()): boolean {
  return card.dueAt <= now;
}

export function previewIntervalLabel(card: SrsCard, quality: SrsQuality): string {
  if (quality < 3) return '10 min';
  const next = reviewSrsCard(card, quality, 0);
  if (next.intervalDays <= 1) return '1 día';
  if (next.intervalDays < 30) return `${next.intervalDays} días`;
  const months = Math.round(next.intervalDays / 30);
  return `${months} mes${months > 1 ? 'es' : ''}`;
}

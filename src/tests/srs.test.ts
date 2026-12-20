import { describe, expect, it } from 'vitest';
import { createSrsCard, isCardDue, reviewSrsCard } from '../utils/srs';

const sampleVocab = {
  id: 'vt1',
  hanzi: '你好',
  pinyin: 'nǐ hǎo',
  toneNumbers: '3-3',
  pos: 'exp.',
  es: 'Hola',
  spanishPhoneticHint: 'ní jǎo',
  exampleHanzi: '你好！',
  examplePinyin: 'Nǐ hǎo!',
  exampleEs: '¡Hola!',
};

describe('SM-2 SRS for Chinese flashcards', () => {
  it('creates a card due immediately', () => {
    const card = createSrsCard(sampleVocab, 'hsk0-u1-l1', 'HSK0', 1000);
    expect(isCardDue(card, 1000)).toBe(true);
    expect(card.repetitions).toBe(0);
  });

  it('schedules increasing intervals for good answers', () => {
    const c0 = createSrsCard(sampleVocab, 'hsk0-u1-l1', 'HSK0', 0);
    const c1 = reviewSrsCard(c0, 4, 0);
    expect(c1.intervalDays).toBe(1);
    const c2 = reviewSrsCard(c1, 4, 0);
    expect(c2.intervalDays).toBe(6);
  });

  it('resets repetitions on forget', () => {
    const c0 = createSrsCard(sampleVocab, 'hsk0-u1-l1', 'HSK0', 0);
    const c1 = reviewSrsCard(c0, 4, 0);
    const cForgot = reviewSrsCard(c1, 0, 0);
    expect(cForgot.repetitions).toBe(0);
    expect(cForgot.intervalDays).toBe(0);
  });
});

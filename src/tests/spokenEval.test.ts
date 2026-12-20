import { describe, expect, it } from 'vitest';
import { getToneNumber, splitPinyinSyllables } from '../utils/pinyinLookup';
import { evaluateSpokenChineseDetailed } from '../utils/spokenEval';

describe('Mandarin Pinyin syllable splitter and tone evaluator', () => {
  it('splits spaced and joined Pinyin strings into syllables', () => {
    expect(splitPinyinSyllables('Nǐ hǎo, wǒ jiào Dàwèi.')).toEqual([
      'Nǐ',
      'hǎo',
      'wǒ',
      'jiào',
      'Dà',
      'wèi',
    ]);
    expect(splitPinyinSyllables('Xībānyárén')).toEqual(['Xī', 'bān', 'yá', 'rén']);
    expect(splitPinyinSyllables('duìbuqǐ')).toEqual(['duì', 'bu', 'qǐ']);
    expect(splitPinyinSyllables('xièxie')).toEqual(['xiè', 'xie']);
    expect(splitPinyinSyllables('Zhōngguórén')).toEqual(['Zhōng', 'guó', 'rén']);
  });

  it('extracts tone numbers accurately including neutral tone', () => {
    expect(getToneNumber('mā')).toBe(1);
    expect(getToneNumber('má')).toBe(2);
    expect(getToneNumber('mǎ')).toBe(3);
    expect(getToneNumber('mà')).toBe(4);
    expect(getToneNumber('ma')).toBe(5);
    expect(getToneNumber('xie')).toBe(5);
  });

  it('flags tone mismatch when plain Pinyin matches with a different tone', () => {
    const res = evaluateSpokenChineseDetailed('马', ['妈'], 'mǎ');
    expect(res.syllables).toHaveLength(1);
    expect(res.syllables[0].status).toBe('tone');
    expect(res.syllables[0].matched).toBe(false);
    expect(res.syllables[0].expectedTone).toBe(3);
    expect(res.syllables[0].heardTone).toBe(1);
    expect(res.score).toBe(60);
    expect(res.passed).toBe(false);
    expect(res.summaryEs).toContain('mǎ');
  });

  it('credits tone-3 sandhi (3+3 spoken as 2+3) as exact', () => {
    const res = evaluateSpokenChineseDetailed('你好', ['泥好'], 'nǐ hǎo');
    expect(res.syllables.every((s) => s.status === 'exact')).toBe(true);
    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
  });

  it('detects near consonant/final mismatch and omitted syllables', () => {
    const nearRes = evaluateSpokenChineseDetailed('十', ['四'], 'shí');
    expect(nearRes.syllables[0].status).toBe('near');
    expect(nearRes.score).toBe(35);

    const missRes = evaluateSpokenChineseDetailed('对不起', ['对'], 'duìbuqǐ');
    expect(missRes.syllables[0].status).toBe('exact');
    expect(missRes.syllables[1].status).toBe('miss');
    expect(missRes.syllables[2].status).toBe('miss');
    expect(missRes.summaryEs).toContain('Repite despacio');
  });
});

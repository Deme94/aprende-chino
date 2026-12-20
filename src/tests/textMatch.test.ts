import { describe, expect, it } from 'vitest';
import {
  checkChineseAnswer,
  evaluateChineseWriting,
  evaluateSpokenChinese,
  markedPinyinToNumbered,
  normalizeChinese,
  pinyinToPlain,
} from '../utils/textMatch';

describe('Chinese textMatch utilities', () => {
  it('strips Chinese punctuation cleanly', () => {
    expect(normalizeChinese('你好，谢谢！')).toBe('你好谢谢');
  });

  it('converts tone-marked pinyin to numbered and plain pinyin', () => {
    expect(markedPinyinToNumbered('nǐ hǎo')).toBe('ni3hao3');
    expect(pinyinToPlain('lǜ chá')).toBe('lvcha');
  });

  it('accepts Hanzi, tone-marked Pinyin, numbered Pinyin, and toneless with warning', () => {
    expect(checkChineseAnswer('谢谢', ['谢谢'], ['xièxie']).isCorrect).toBe(true);
    expect(checkChineseAnswer('谢谢', ['谢谢'], ['xièxie']).toneWarning).toBe(false);

    expect(checkChineseAnswer('nǐ hǎo', ['你好'], ['nǐ hǎo']).isCorrect).toBe(true);
    expect(checkChineseAnswer('nǐ hǎo', ['你好'], ['nǐ hǎo']).toneWarning).toBe(false);

    expect(checkChineseAnswer('ni3 hao3', ['你好'], ['nǐ hǎo']).isCorrect).toBe(true);
    expect(checkChineseAnswer('ni3 hao3', ['你好'], ['nǐ hǎo']).toneWarning).toBe(false);

    const toneless = checkChineseAnswer('ni hao', ['你好'], ['nǐ hǎo']);
    expect(toneless.isCorrect).toBe(true);
    expect(toneless.toneWarning).toBe(true);

    expect(checkChineseAnswer('再见', ['你好'], ['nǐ hǎo']).isCorrect).toBe(false);
  });

  it('grades Chinese writing fairly for Hanzi, plain Pinyin, and mixed inputs', () => {
    const hints = ['你好', '我叫', '西班牙', '家'];
    const hintsPy = ['nǐ hǎo', 'wǒ jiào', 'Xībānyá', 'jiā'];

    const hanziRes = evaluateChineseWriting('你好！我叫大卫，我是西班牙人。我家有三口人。', hints, hintsPy);
    expect(hanziRes.effectiveUnits).toBeGreaterThanOrEqual(10);
    expect(hanziRes.matchedHints).toEqual(hints);

    const plainPyRes = evaluateChineseWriting(
      'ni hao wo jiao David wo shi Xibanyaren wo jia you san kou ren',
      hints,
      hintsPy
    );
    expect(plainPyRes.effectiveUnits).toBeGreaterThanOrEqual(10);
    expect(plainPyRes.matchedHints).toEqual(hints);

    const mixedRes = evaluateChineseWriting('你好! wo jiao David, 我是 Xībānyárén, wo jia you san kou ren', hints, hintsPy);
    expect(mixedRes.effectiveUnits).toBeGreaterThanOrEqual(10);
    expect(mixedRes.matchedHints).toEqual(hints);
  });

  it('evaluates spoken Mandarin character accuracy', () => {
    const ok = evaluateSpokenChinese('你好，我是西班牙人。', ['你好我是西班牙人']);
    expect(ok.passed).toBe(true);
    expect(ok.score).toBe(100);

    const fail = evaluateSpokenChinese('你好我是西班牙人', ['再见']);
    expect(fail.passed).toBe(false);
    expect(fail.score).toBeLessThan(50);
  });
});

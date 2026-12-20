import { describe, expect, it } from 'vitest';
import { formatChineseText, resolveHanziPinyin } from '../utils/pinyinLookup';
import { pinyinToPlain } from '../utils/textMatch';

describe('pinyinLookup utilities', () => {
  it('resolves common HSK0 words and sentences into pinyin', () => {
    expect(pinyinToPlain(resolveHanziPinyin('对不起') ?? '')).toBe('duibuqi');
    expect(pinyinToPlain(resolveHanziPinyin('不客气！') ?? '')).toBe('bukeqi');
    expect(resolveHanziPinyin('不客气！')?.endsWith('!')).toBe(true);
    expect(pinyinToPlain(resolveHanziPinyin('谢谢') ?? '')).toBe('xiexie');
    expect(pinyinToPlain(resolveHanziPinyin('再见') ?? '')).toBe('zaijian');
    expect(pinyinToPlain(resolveHanziPinyin('您好') ?? '')).toBe('ninhao');
    expect(pinyinToPlain(resolveHanziPinyin('你是哪国人？') ?? '')).toBe('nishinaguoren');
    expect(resolveHanziPinyin('你是哪国人？')?.endsWith('?')).toBe(true);
  });

  it('formats chinese text according to script mode', () => {
    expect(formatChineseText('对不起', 'duìbuqǐ', 'pinyin')).toEqual({ primary: 'duìbuqǐ' });
    expect(formatChineseText('对不起', 'duìbuqǐ', 'both')).toEqual({ primary: '对不起', secondary: 'duìbuqǐ' });
    expect(formatChineseText('对不起', 'duìbuqǐ', 'hanzi')).toEqual({ primary: '对不起' });
  });
});

import { ALL_LESSONS } from '../data/curriculum';
import { ERROR_DETECTIVE_ITEMS } from '../data/errorDetective';
import { ALL_VOCAB_BANK_ITEMS } from '../data/vocabBank';
import type { ScriptDisplayMode } from '../types/curriculum';
import { normalizeChinese } from './textMatch';

const HANZI_RE = /[\u4e00-\u9fff]/;

const CORE_PINYIN_ENTRIES: [string, string][] = [
  ['我', 'wǒ'],
  ['你', 'nǐ'],
  ['您', 'nín'],
  ['他', 'tā'],
  ['她', 'tā'],
  ['们', 'men'],
  ['的', 'de'],
  ['是', 'shì'],
  ['不', 'bù'],
  ['了', 'le'],
  ['吗', 'ma'],
  ['呢', 'ne'],
  ['吧', 'ba'],
  ['在', 'zài'],
  ['有', 'yǒu'],
  ['没', 'méi'],
  ['很', 'hěn'],
  ['好', 'hǎo'],
  ['叫', 'jiào'],
  ['去', 'qù'],
  ['来', 'lái'],
  ['吃', 'chī'],
  ['喝', 'hē'],
  ['要', 'yào'],
  ['想', 'xiǎng'],
  ['会', 'huì'],
  ['能', 'néng'],
  ['和', 'hé'],
  ['都', 'dōu'],
  ['也', 'yě'],
  ['就', 'jiù'],
  ['才', 'cái'],
  ['把', 'bǎ'],
  ['被', 'bèi'],
  ['比', 'bǐ'],
  ['得', 'de'],
  ['过', 'guo'],
  ['个', 'gè'],
  ['杯', 'bēi'],
  ['块', 'kuài'],
  ['人', 'rén'],
  ['家', 'jiā'],
  ['大', 'dà'],
  ['小', 'xiǎo'],
  ['多', 'duō'],
  ['少', 'shǎo'],
  ['这', 'zhè'],
  ['那', 'nà'],
  ['哪', 'nǎ'],
  ['几', 'jǐ'],
  ['一', 'yī'],
  ['二', 'èr'],
  ['三', 'sān'],
  ['四', 'sì'],
  ['五', 'wǔ'],
  ['六', 'liù'],
  ['七', 'qī'],
  ['八', 'bā'],
  ['九', 'jiǔ'],
  ['十', 'shí'],
  ['两', 'liǎng'],
  ['百', 'bǎi'],
  ['零', 'líng'],
  ['对', 'duì'],
  ['起', 'qǐ'],
  ['谢', 'xiè'],
  ['再', 'zài'],
  ['见', 'jiàn'],
  ['请', 'qǐng'],
  ['进', 'jìn'],
  ['坐', 'zuò'],
  ['买', 'mǎi'],
  ['卖', 'mài'],
  ['看', 'kàn'],
  ['说', 'shuō'],
  ['听', 'tīng'],
  ['读', 'dú'],
  ['写', 'xiě'],
  ['学', 'xué'],
  ['做', 'zuò'],
  ['给', 'gěi'],
  ['到', 'dào'],
  ['从', 'cóng'],
  ['离', 'lí'],
  ['别', 'bié'],
  ['太', 'tài'],
  ['真', 'zhēn'],
  ['最', 'zuì'],
  ['更', 'gèng'],
  ['还', 'hái'],
  ['只', 'zhǐ'],
  ['先', 'xiān'],
  ['然', 'rán'],
  ['后', 'hòu'],
  ['上', 'shàng'],
  ['下', 'xià'],
  ['里', 'lǐ'],
  ['外', 'wài'],
  ['前', 'qián'],
  ['左', 'zuǒ'],
  ['右', 'yòu'],
  ['中', 'zhōng'],
  ['天', 'tiān'],
  ['年', 'nián'],
  ['月', 'yuè'],
  ['日', 'rì'],
  ['号', 'hào'],
  ['点', 'diǎn'],
  ['分', 'fēn'],
  ['半', 'bàn'],
  ['钱', 'qián'],
  ['水', 'shuǐ'],
  ['茶', 'chá'],
  ['猫', 'māo'],
  ['狗', 'gǒu'],
  ['书', 'shū'],
  ['车', 'chē'],
  ['门', 'mén'],
  ['热', 'rè'],
  ['冷', 'lěng'],
  ['冰', 'bīng'],
  ['辣', 'là'],
  ['甜', 'tián'],
  ['新', 'xīn'],
  ['旧', 'jiù'],
  ['贵', 'guì'],
  ['忙', 'máng'],
  ['累', 'lèi'],
  ['快', 'kuài'],
  ['慢', 'màn'],
  ['远', 'yuǎn'],
  ['近', 'jìn'],
  ['高', 'gāo'],
  ['长', 'cháng'],
  ['短', 'duǎn'],
  ['红', 'hóng'],
  ['白', 'bái'],
  ['黑', 'hēi'],
  ['绿', 'lǜ'],
  ['女', 'nǚ'],
  ['男', 'nán'],
  ['老', 'lǎo'],
  ['师', 'shī'],
  ['生', 'shēng'],
  ['国', 'guó'],
  ['北', 'běi'],
  ['京', 'jīng'],
  ['海', 'hǎi'],
  ['马', 'mǎ'],
  ['德', 'dé'],
  ['王', 'Wáng'],
  ['林', 'Lín'],
  ['大卫', 'Dàwèi'],
  ['安娜', 'Ānnà'],
  ['小美', 'Xiǎoměi'],
  ['西班牙', 'Xībānyá'],
  ['西班牙人', 'Xībānyárén'],
  ['中国', 'Zhōngguó'],
  ['中国人', 'Zhōngguórén'],
  ['你好吗', 'Nǐ hǎo ma'],
  ['不客气', 'bú kèqi'],
  ['对不起', 'duìbuqǐ'],
  ['没关系', 'méi guānxi'],
  ['谢谢你', 'xièxie nǐ'],
  ['明天见', 'míngtiān jiàn'],
  ['请进', 'qǐng jìn'],
  ['请坐', 'qǐng zuò'],
  ['请问', 'qǐngwèn'],
  ['多少钱', 'duōshao qián'],
  ['哪国人', 'nǎ guó rén'],
  ['什么名字', 'shénme míngzi'],
  ['不用谢', 'búyòng xiè'],
  ['好的', 'hǎo de'],
  ['不是', 'bú shì'],
  ['没有', 'méiyǒu'],
];

const PINYIN_DICT = new Map<string, string>();

function registerEntry(hanzi: string | undefined, pinyin: string | undefined, overwrite = false) {
  if (!hanzi || !pinyin) return;
  const key = normalizeChinese(hanzi);
  const cleanPinyin = pinyin.trim();
  if (!key || !cleanPinyin || !HANZI_RE.test(key)) return;
  if (overwrite || !PINYIN_DICT.has(key)) {
    PINYIN_DICT.set(key, cleanPinyin);
  }
}

for (const [hz, py] of CORE_PINYIN_ENTRIES) {
  registerEntry(hz, py, true);
}

for (const lesson of ALL_LESSONS) {
  for (const v of lesson.vocab) {
    registerEntry(v.hanzi, v.pinyin, true);
    registerEntry(v.exampleHanzi, v.examplePinyin);
  }
  for (const gp of lesson.grammar) {
    for (const ex of gp.examples) {
      if (!ex.pinyin.includes('→')) {
        registerEntry(ex.hanzi, ex.pinyin);
      }
    }
  }
  for (const line of lesson.dialogue.lines) {
    registerEntry(line.hanzi, line.pinyin);
  }
  for (const ex of lesson.exercises) {
    if (ex.type === 'fill-blank' || ex.type === 'dictation') {
      if (ex.acceptedHanzi[0] && ex.acceptedPinyin[0]) {
        registerEntry(ex.acceptedHanzi[0], ex.acceptedPinyin[0], true);
      }
    } else if (ex.type === 'dialogue-complete') {
      registerEntry(ex.lineAHanzi, ex.lineAPinyin);
    } else if (ex.type === 'speaking') {
      registerEntry(ex.targetHanzi, ex.targetPinyin);
    } else if (ex.type === 'matching') {
      for (const pair of ex.pairs) {
        if (pair.left && pair.leftPinyin) {
          registerEntry(pair.left, pair.leftPinyin, true);
        }
      }
    } else if (ex.type === 'word-order' && ex.wordPinyins) {
      ex.words.forEach((w, idx) => {
        if (ex.wordPinyins?.[idx]) {
          registerEntry(w, ex.wordPinyins[idx]);
        }
      });
    }
  }
}

for (const item of ALL_VOCAB_BANK_ITEMS) {
  registerEntry(item.hanzi, item.pinyin);
}

for (const det of ERROR_DETECTIVE_ITEMS) {
  registerEntry(det.correctedSentenceHanzi, det.correctedSentencePinyin);
}

export function hasHanzi(text: string): boolean {
  return HANZI_RE.test(text);
}

function getTrailingMark(text: string): string {
  const trimmed = text.trim();
  if (trimmed.endsWith('？') || trimmed.endsWith('?')) return '?';
  if (trimmed.endsWith('！') || trimmed.endsWith('!')) return '!';
  return '';
}

function segmentHanziRun(run: string): { text: string; matchedChars: number } {
  const chars = Array.from(run);
  const parts: string[] = [];
  let matchedChars = 0;
  let i = 0;

  while (i < chars.length) {
    let found = false;
    const maxLen = Math.min(8, chars.length - i);
    for (let len = maxLen; len >= 1; len--) {
      const slice = chars.slice(i, i + len).join('');
      const hit = PINYIN_DICT.get(slice);
      if (hit) {
        parts.push(hit);
        matchedChars += len;
        i += len;
        found = true;
        break;
      }
    }
    if (!found) {
      parts.push(chars[i]);
      i += 1;
    }
  }

  return { text: parts.join(' '), matchedChars };
}

export function resolveHanziPinyin(text: string): string | null {
  if (!text || !hasHanzi(text)) return null;

  const trimmed = text.trim();
  const mark = getTrailingMark(trimmed);
  const exactKey = normalizeChinese(trimmed);
  const direct = PINYIN_DICT.get(exactKey);
  if (direct) {
    const hasEndMark = /[?!？！]$/.test(direct);
    return mark && !hasEndMark ? `${direct}${mark}` : direct;
  }

  const totalHanzi = (trimmed.match(/[\u4e00-\u9fff]/g) ?? []).length;
  if (totalHanzi === 0) return null;

  const tokens = trimmed.split(/([\u4e00-\u9fff]+)/g);
  let matchedTotal = 0;
  const out = tokens
    .map((tok) => {
      if (!tok) return '';
      if (HANZI_RE.test(tok)) {
        const seg = segmentHanziRun(tok);
        matchedTotal += seg.matchedChars;
        return seg.text;
      }
      return tok
        .replace(/，/g, ', ')
        .replace(/。/g, '. ')
        .replace(/？/g, '? ')
        .replace(/！/g, '! ')
        .replace(/、/g, ' / ');
    })
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,?!.])/g, '$1')
    .trim();

  if (matchedTotal / totalHanzi < 0.5) return null;
  return out;
}

export function formatChineseText(
  hanzi: string,
  pinyin: string | null,
  mode: ScriptDisplayMode
): { primary: string; secondary?: string } {
  if (mode === 'pinyin' && pinyin) {
    return { primary: pinyin };
  }
  if (mode === 'both' && pinyin) {
    return { primary: hanzi, secondary: pinyin };
  }
  return { primary: hanzi };
}

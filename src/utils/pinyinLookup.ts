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
  ['它', 'tā'],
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
  // Common ASR homophones & tone-contrast characters
  ['妈', 'mā'],
  ['麻', 'má'],
  ['骂', 'mà'],
  ['泥', 'ní'],
  ['拟', 'nǐ'],
  ['豪', 'háo'],
  ['鞋', 'xié'],
  ['系', 'xì'],
  ['西', 'xī'],
  ['喜', 'xǐ'],
  ['时', 'shí'],
  ['事', 'shì'],
  ['市', 'shì'],
  ['试', 'shì'],
  ['死', 'sǐ'],
  ['思', 'sī'],
  ['睡', 'shuì'],
  ['问', 'wèn'],
  ['文', 'wén'],
  ['闻', 'wén'],
  ['拔', 'bá'],
  ['爸', 'bà'],
  ['塔', 'tǎ'],
  ['客', 'kè'],
  ['可', 'kě'],
  ['课', 'kè'],
  ['气', 'qì'],
  ['奇', 'qí'],
  ['骑', 'qí'],
  ['队', 'duì'],
  ['关', 'guān'],
  ['馆', 'guǎn'],
  ['管', 'guǎn'],
  ['件', 'jiàn'],
  ['建', 'jiàn'],
  ['间', 'jiān'],
  ['清', 'qīng'],
  ['轻', 'qīng'],
  ['晴', 'qíng'],
  ['情', 'qíng'],
  ['教', 'jiāo'],
  ['觉', 'jué'],
  ['脚', 'jiǎo'],
  ['明', 'míng'],
  ['命', 'mìng'],
  ['自', 'zì'],
  ['子', 'zǐ'],
  ['钟', 'zhōng'],
  ['种', 'zhǒng'],
  ['重', 'zhòng'],
  ['果', 'guǒ'],
  ['锅', 'guō'],
  ['班', 'bān'],
  ['办', 'bàn'],
  ['板', 'bǎn'],
  ['牙', 'yá'],
  ['呀', 'ya'],
  ['亚', 'yà'],
  ['认', 'rèn'],
  ['任', 'rèn'],
  ['握', 'wò'],
  ['恨', 'hèn'],
  ['搞', 'gǎo'],
  ['告', 'gào'],
  ['兴', 'xìng'],
  ['星', 'xīng'],
  ['行', 'xíng'],
  ['醒', 'xǐng'],
  ['姓', 'xìng'],
  ['识', 'shí'],
  ['实', 'shí'],
  ['食', 'shí'],
  ['石', 'shí'],
  ['失', 'shī'],
  ['诗', 'shī'],
  ['亮', 'liàng'],
  ['量', 'liàng'],
  ['凉', 'liáng'],
  ['查', 'chá'],
  ['差', 'chà'],
  ['咖', 'kā'],
  ['卡', 'kǎ'],
  ['啡', 'fēi'],
  ['飞', 'fēi'],
  ['非', 'fēi'],
  ['肥', 'féi'],
  ['费', 'fèi'],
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

const PINYIN_TONE_PLAIN_MAP: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'v', ǘ: 'v', ǚ: 'v', ǜ: 'v',
  ü: 'v',
};

const PINYIN_INITIALS = [
  'zh', 'ch', 'sh',
  'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's',
  'y', 'w',
];

const PINYIN_FINALS = [
  'iang', 'iong', 'uang', 'ueng',
  'ang', 'eng', 'ing', 'ong',
  'iao', 'iou', 'uai', 'uei',
  'ian', 'uan', 'van', 'uen', 'ier',
  'ai', 'ei', 'ao', 'ou', 'an', 'en', 'in', 'un', 'vn',
  'ia', 'ie', 'ua', 'uo', 'ue', 've', 'iu', 'ui', 'er',
  'a', 'o', 'e', 'i', 'u', 'v',
];

export function getToneNumber(syllable: string): 1 | 2 | 3 | 4 | 5 {
  if (/[āēīōūǖĀĒĪŌŪǕ]/.test(syllable)) return 1;
  if (/[áéíóúǘÁÉÍÓÚǗ]/.test(syllable)) return 2;
  if (/[ǎěǐǒǔǚǍĚǏǑǓǙ]/.test(syllable)) return 3;
  if (/[àèìòùǜÀÈÌÒÙǛ]/.test(syllable)) return 4;
  const digit = syllable.match(/([1-5])$/)?.[1];
  if (digit === '1') return 1;
  if (digit === '2') return 2;
  if (digit === '3') return 3;
  if (digit === '4') return 4;
  return 5;
}

function toPlainChunk(text: string): string {
  return text
    .toLowerCase()
    .replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g, (ch) => PINYIN_TONE_PLAIN_MAP[ch] ?? ch);
}

function matchValidSyllableLengths(plain: string, pos: number): number[] {
  const rest = plain.slice(pos);
  if (!rest) return [];
  const lengths = new Set<number>();

  // Zero-initial syllables
  for (const fin of PINYIN_FINALS) {
    if (rest.startsWith(fin)) {
      lengths.add(fin.length);
      if (fin !== 'er' && rest.startsWith(`${fin}r`)) {
        lengths.add(fin.length + 1);
      }
    }
  }

  // Initial + final syllables
  for (const init of PINYIN_INITIALS) {
    if (!rest.startsWith(init)) continue;
    const afterInit = rest.slice(init.length);
    for (const fin of PINYIN_FINALS) {
      if (afterInit.startsWith(fin)) {
        lengths.add(init.length + fin.length);
        if (fin !== 'er' && afterInit.startsWith(`${fin}r`)) {
          lengths.add(init.length + fin.length + 1);
        }
      }
    }
  }

  // Prefer longer syllables first (while keeping backtracking for ambig n/ng/r)
  return [...lengths].sort((a, b) => b - a);
}

function segmentPlainSyllables(plain: string): [number, number][] | null {
  const memo = new Map<number, [number, number][] | null>();

  const solve = (pos: number): [number, number][] | null => {
    if (pos === plain.length) return [];
    if (memo.has(pos)) return memo.get(pos)!;

    const candidates = matchValidSyllableLengths(plain, pos);
    for (const len of candidates) {
      // Only allow trailing erhua 'r' at end of chunk or before a consonant (never steal initial 'r' from e.g. "yá-rén")
      const slice = plain.slice(pos, pos + len);
      const endsWithErhua =
        len >= 2 &&
        slice.endsWith('r') &&
        slice !== 'er' &&
        !slice.endsWith('er');
      if (endsWithErhua && pos + len < plain.length && /[aeiouv]/.test(plain[pos + len])) {
        continue;
      }
      const tail = solve(pos + len);
      if (tail !== null) {
        if (endsWithErhua && pos + len === plain.length) {
          const out: [number, number][] = [[pos, pos + len]];
          memo.set(pos, out);
          return out;
        }
        const out: [number, number][] = [[pos, pos + len], ...tail];
        memo.set(pos, out);
        return out;
      }
    }

    memo.set(pos, null);
    return null;
  };

  return solve(0);
}

export function splitPinyinSyllables(pinyin: string): string[] {
  if (!pinyin) return [];
  const rawChunks = pinyin
    .replace(/[’']/g, ' ')
    .match(/[a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛ]+[1-5]?/g);
  if (!rawChunks) return [];

  const result: string[] = [];
  for (const chunk of rawChunks) {
    const toneDigit = chunk.match(/[1-5]$/)?.[0] ?? '';
    const letters = toneDigit ? chunk.slice(0, -1) : chunk;
    const plain = toPlainChunk(letters);
    const spans = segmentPlainSyllables(plain);
    if (spans && spans.length > 0) {
      spans.forEach(([s, e], idx) => {
        const piece = letters.slice(s, e);
        result.push(idx === spans.length - 1 ? `${piece}${toneDigit}` : piece);
      });
    } else {
      result.push(chunk);
    }
  }
  return result;
}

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

function registerCharEntriesFromPair(hanzi: string | undefined, pinyin: string | undefined) {
  if (!hanzi || !pinyin) return;
  const chars = Array.from(normalizeChinese(hanzi));
  if (chars.length <= 1) return;
  const syls = splitPinyinSyllables(pinyin);
  if (syls.length !== chars.length) return;
  chars.forEach((ch, idx) => {
    registerEntry(ch, syls[idx], false);
  });
}

for (const lesson of ALL_LESSONS) {
  for (const v of lesson.vocab) {
    registerEntry(v.hanzi, v.pinyin, true);
    registerCharEntriesFromPair(v.hanzi, v.pinyin);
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
  registerCharEntriesFromPair(item.hanzi, item.pinyin);
}

for (const det of ERROR_DETECTIVE_ITEMS) {
  registerEntry(det.correctedSentenceHanzi, det.correctedSentencePinyin);
}

export function getCharPinyin(ch: string): string | null {
  return PINYIN_DICT.get(ch) ?? null;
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

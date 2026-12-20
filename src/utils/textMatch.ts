const TONE_MAP: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'v', ǘ: 'v', ǚ: 'v', ǜ: 'v',
  ü: 'v',
};

export function normalizeChinese(text: string): string {
  return String(text || '')
    .replace(/[\s，。！？、；：“”‘’（）()《》【】\[\].,!?;:"'—–\-_/·…]/g, '')
    .trim();
}

export function pinyinToPlain(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g, (ch) => TONE_MAP[ch] ?? ch)
    .replace(/u:/g, 'v')
    .replace(/[1-5]/g, '')
    .replace(/[\s，。！？、；：“”‘’（）().,!?;:"'—–\-_/·]/g, '')
    .trim();
}

export function normalizePinyinWithTones(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/ü/g, 'v')
    .replace(/u:/g, 'v')
    .replace(/[\s，。！？、；：“”‘’（）().,!?;:"'—–\-_/·]/g, '')
    .trim();
}

/**
 * Converts tone-marked pinyin like "nǐ hǎo" -> "ni3hao3" for comparing numbered inputs.
 */
const TONE_TO_NUM: Record<string, [string, string]> = {
  ā: ['a', '1'], á: ['a', '2'], ǎ: ['a', '3'], à: ['a', '4'],
  ē: ['e', '1'], é: ['e', '2'], ě: ['e', '3'], è: ['e', '4'],
  ī: ['i', '1'], í: ['i', '2'], ǐ: ['i', '3'], ì: ['i', '4'],
  ō: ['o', '1'], ó: ['o', '2'], ǒ: ['o', '3'], ò: ['o', '4'],
  ū: ['u', '1'], ú: ['u', '2'], ǔ: ['u', '3'], ù: ['u', '4'],
  ǖ: ['v', '1'], ǘ: ['v', '2'], ǚ: ['v', '3'], ǜ: ['v', '4'],
};

export function markedPinyinToNumbered(text: string): string {
  const syllables = String(text || '')
    .toLowerCase()
    .replace(/[\s，。！？、；：“”‘’（）().,!?;:"'—–\-_/·]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  return syllables
    .map((syl) => {
      let tone = '';
      const plain = syl.replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, (ch) => {
        const mapped = TONE_TO_NUM[ch];
        if (mapped) {
          tone = mapped[1];
          return mapped[0];
        }
        return ch;
      }).replace(/ü|u:/g, 'v');
      return `${plain}${tone}`;
    })
    .join('');
}

export function numberedToPlainPinyin(text: string): string {
  return pinyinToPlain(text);
}

export interface ChineseAnswerCheck {
  isCorrect: boolean;
  toneWarning: boolean;
  expected: string;
}

/**
 * Accepts:
 * 1) Exact Chinese characters (Hanzi)
 * 2) Exact tone-marked Pinyin (e.g. "nǐ hǎo")
 * 3) Exact numbered Pinyin (e.g. "ni3 hao3")
 * 4) Toneless Pinyin (marked correct with toneWarning: true)
 */
export function checkChineseAnswer(
  input: string,
  acceptedHanzi: string[],
  acceptedPinyin: string[]
): ChineseAnswerCheck {
  const safeExpected = acceptedHanzi[0] ?? acceptedPinyin[0] ?? '';
  const normHanzi = normalizeChinese(input);
  const normPinyinExact = normalizePinyinWithTones(input);
  const normPinyinPlain = pinyinToPlain(input);

  if (!normHanzi && !normPinyinPlain) {
    return { isCorrect: false, toneWarning: false, expected: safeExpected };
  }

  for (const h of acceptedHanzi) {
    if (normalizeChinese(h) === normHanzi) {
      return { isCorrect: true, toneWarning: false, expected: h };
    }
  }

  for (const p of acceptedPinyin) {
    if (normalizePinyinWithTones(p) === normPinyinExact) {
      return { isCorrect: true, toneWarning: false, expected: safeExpected };
    }
    const numbered = markedPinyinToNumbered(p);
    if (numbered && numbered === normPinyinExact) {
      return { isCorrect: true, toneWarning: false, expected: safeExpected };
    }
  }

  for (const p of acceptedPinyin) {
    if (pinyinToPlain(p) === normPinyinPlain && normPinyinPlain.length > 0) {
      return { isCorrect: true, toneWarning: true, expected: `${safeExpected} (${p})` };
    }
  }

  return { isCorrect: false, toneWarning: false, expected: safeExpected };
}

export interface SpokenCharDiff {
  char: string;
  matched: boolean;
}

export interface SpokenEvaluationResult {
  bestTranscript: string;
  score: number;
  passed: boolean;
  charDiff: SpokenCharDiff[];
}

export function evaluateSpokenChinese(
  expectedHanzi: string,
  transcripts: string[]
): SpokenEvaluationResult {
  const expectedChars = Array.from(normalizeChinese(expectedHanzi));
  if (expectedChars.length === 0) {
    return {
      bestTranscript: transcripts[0] ?? '',
      score: 100,
      passed: true,
      charDiff: [],
    };
  }

  const candidates = transcripts.filter((t) => normalizeChinese(t).length > 0);
  if (candidates.length === 0) {
    return {
      bestTranscript: '',
      score: 0,
      passed: false,
      charDiff: expectedChars.map((char) => ({ char, matched: false })),
    };
  }

  let best: SpokenEvaluationResult | null = null;
  for (const raw of candidates) {
    const spokenChars = Array.from(normalizeChinese(raw));
    const remaining = new Map<string, number>();
    for (const ch of spokenChars) {
      remaining.set(ch, (remaining.get(ch) ?? 0) + 1);
    }

    let matched = 0;
    const charDiff: SpokenCharDiff[] = expectedChars.map((ch) => {
      const cnt = remaining.get(ch) ?? 0;
      if (cnt > 0) {
        remaining.set(ch, cnt - 1);
        matched += 1;
        return { char: ch, matched: true };
      }
      return { char: ch, matched: false };
    });

    const score = Math.round((matched / expectedChars.length) * 100);
    const res: SpokenEvaluationResult = {
      bestTranscript: raw.trim(),
      score,
      passed: score >= 70,
      charDiff,
    };
    if (!best || res.score > best.score) best = res;
  }

  return best!;
}

export function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = () => {
    hash += 0x6d2b79f5;
    let t = hash;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((v, idx) => v === items[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export interface WritingEvaluationResult {
  effectiveUnits: number;
  matchedHints: string[];
}

export function evaluateChineseWriting(
  text: string,
  targetHints: string[],
  targetHintsPinyin: string[] = []
): WritingEvaluationResult {
  const hanziCount = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const withoutHanzi = text.replace(/[\u4e00-\u9fff]/g, ' ');
  const latinRuns = withoutHanzi.match(/[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+/g) ?? [];
  const pinyinUnits = latinRuns.reduce(
    (sum, tok) => sum + (tok.length <= 5 ? 1 : Math.ceil(tok.length / 3.5)),
    0
  );
  const effectiveUnits = hanziCount + pinyinUnits;

  const plainInput = pinyinToPlain(text);
  const matchedHints = targetHints.filter((h, i) => {
    if (text.includes(h)) return true;
    const hintPy = targetHintsPinyin[i];
    if (!hintPy) return false;
    const plainHint = pinyinToPlain(hintPy);
    return plainHint.length > 0 && plainInput.includes(plainHint);
  });

  return { effectiveUnits, matchedHints };
}

import {
  getCharPinyin,
  getToneNumber,
  resolveHanziPinyin,
  splitPinyinSyllables,
} from './pinyinLookup';
import { normalizeChinese, pinyinToPlain } from './textMatch';

export type SpokenSyllableStatus = 'exact' | 'tone' | 'near' | 'miss';

export interface SpokenSyllableDiff {
  char: string;
  expectedPinyin: string;
  expectedTone: 1 | 2 | 3 | 4 | 5;
  heardChar?: string;
  heardPinyin?: string;
  heardTone?: 1 | 2 | 3 | 4 | 5;
  status: SpokenSyllableStatus;
  matched: boolean;
}

export interface DetailedSpokenChineseResult {
  bestTranscript: string;
  bestTranscriptPinyin: string | null;
  score: number;
  passed: boolean;
  syllables: SpokenSyllableDiff[];
  summaryEs: string;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function toneLabel(tone: 1 | 2 | 3 | 4 | 5): string {
  return tone === 5 ? 'T0' : `T${tone}`;
}

interface PairEval {
  status: SpokenSyllableStatus;
  credit: number;
  dpScore: number;
}

function scorePair(
  expChar: string,
  expPy: string,
  expTone: 1 | 2 | 3 | 4 | 5,
  nextExpTone: 1 | 2 | 3 | 4 | 5 | null,
  spkChar: string,
  spkPy: string,
  spkTone: 1 | 2 | 3 | 4 | 5
): PairEval {
  if (expChar === spkChar) {
    return { status: 'exact', credit: 1.0, dpScore: 100 };
  }

  const expPlain = pinyinToPlain(expPy);
  const spkPlain = pinyinToPlain(spkPy);

  if (expPlain && spkPlain && expPlain === spkPlain) {
    if (expTone === spkTone) {
      return { status: 'exact', credit: 1.0, dpScore: 95 };
    }
    // Tone-3 sandhi: 3+3 pronounced as 2+3 (e.g. 泥好 matches 你好)
    if (expTone === 3 && nextExpTone === 3 && spkTone === 2) {
      return { status: 'exact', credit: 1.0, dpScore: 92 };
    }
    return { status: 'tone', credit: 0.6, dpScore: 60 };
  }

  if (expPlain && spkPlain && Math.min(expPlain.length, spkPlain.length) >= 2) {
    if (levenshtein(expPlain, spkPlain) === 1) {
      return { status: 'near', credit: 0.35, dpScore: 30 };
    }
  }

  return { status: 'miss', credit: 0.0, dpScore: -20 };
}

function buildSummaryEs(syllables: SpokenSyllableDiff[]): string {
  const toneIssues = syllables.filter((s) => s.status === 'tone');
  const otherIssues = syllables.filter((s) => s.status === 'near' || s.status === 'miss');

  if (toneIssues.length === 0 && otherIssues.length === 0) {
    return '¡Pronunciación clavada! Todos los tonos y sílabas perfectos.';
  }

  const parts: string[] = [];
  if (toneIssues.length > 0) {
    const list = toneIssues
      .slice(0, 3)
      .map((s) => {
        const heardPart =
          s.heardPinyin && s.heardTone
            ? ` (sonó ${s.heardPinyin}, ${toneLabel(s.heardTone)} en vez de ${toneLabel(s.expectedTone)})`
            : '';
        return `${s.expectedPinyin || s.char}${heardPart}`;
      })
      .join(', ');
    parts.push(`Ajusta el tono en: ${list}.`);
  }

  if (otherIssues.length > 0) {
    const list = otherIssues
      .slice(0, 4)
      .map((s) => s.expectedPinyin || s.char)
      .join(', ');
    parts.push(`Repite despacio: ${list}.`);
  }

  return parts.join(' ');
}

function resolveExpectedSyllables(expectedChars: string[], expectedPinyin?: string): string[] {
  if (expectedPinyin) {
    const split = splitPinyinSyllables(expectedPinyin);
    if (split.length === expectedChars.length) {
      return split;
    }
  }
  return expectedChars.map((ch) => getCharPinyin(ch) ?? ch);
}

export function evaluateSpokenChineseDetailed(
  expectedHanzi: string,
  transcripts: string[],
  expectedPinyin?: string
): DetailedSpokenChineseResult {
  const expectedChars = Array.from(normalizeChinese(expectedHanzi));
  if (expectedChars.length === 0) {
    return {
      bestTranscript: transcripts[0] ?? '',
      bestTranscriptPinyin: null,
      score: 100,
      passed: true,
      syllables: [],
      summaryEs: '¡Pronunciación clavada! Todos los tonos y sílabas perfectos.',
    };
  }

  const expSyllables = resolveExpectedSyllables(expectedChars, expectedPinyin);
  const expTones = expSyllables.map((py) => getToneNumber(py));

  const candidates = transcripts.filter((t) => normalizeChinese(t).length > 0);
  if (candidates.length === 0) {
    const missed: SpokenSyllableDiff[] = expectedChars.map((char, i) => ({
      char,
      expectedPinyin: expSyllables[i],
      expectedTone: expTones[i],
      status: 'miss',
      matched: false,
    }));
    return {
      bestTranscript: '',
      bestTranscriptPinyin: null,
      score: 0,
      passed: false,
      syllables: missed,
      summaryEs: buildSummaryEs(missed),
    };
  }

  let best: DetailedSpokenChineseResult | null = null;
  const GAP_PENALTY = -10;

  for (const raw of candidates) {
    const spokenChars = Array.from(normalizeChinese(raw));
    const spkPinyins = spokenChars.map((ch) => getCharPinyin(ch) ?? '');
    const spkTones = spkPinyins.map((py) => getToneNumber(py));

    const m = expectedChars.length;
    const n = spokenChars.length;

    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    const dir: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
      dp[i][0] = i * GAP_PENALTY;
      dir[i][0] = 1; // up (expected char skipped/missed)
    }
    for (let j = 1; j <= n; j++) {
      dp[0][j] = j * GAP_PENALTY;
      dir[0][j] = 2; // left (extra spoken char)
    }

    for (let i = 1; i <= m; i++) {
      const nextTone = i < m ? expTones[i] : null;
      for (let j = 1; j <= n; j++) {
        const pair = scorePair(
          expectedChars[i - 1],
          expSyllables[i - 1],
          expTones[i - 1],
          nextTone,
          spokenChars[j - 1],
          spkPinyins[j - 1],
          spkTones[j - 1]
        );
        const diag = dp[i - 1][j - 1] + pair.dpScore;
        const up = dp[i - 1][j] + GAP_PENALTY;
        const left = dp[i][j - 1] + GAP_PENALTY;

        if (diag >= up && diag >= left) {
          dp[i][j] = diag;
          dir[i][j] = 3;
        } else if (up >= left) {
          dp[i][j] = up;
          dir[i][j] = 1;
        } else {
          dp[i][j] = left;
          dir[i][j] = 2;
        }
      }
    }

    const aligned: SpokenSyllableDiff[] = [];
    let totalCredit = 0;
    let i = m;
    let j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && dir[i][j] === 3) {
        const nextTone = i < m ? expTones[i] : null;
        const pair = scorePair(
          expectedChars[i - 1],
          expSyllables[i - 1],
          expTones[i - 1],
          nextTone,
          spokenChars[j - 1],
          spkPinyins[j - 1],
          spkTones[j - 1]
        );
        totalCredit += pair.credit;
        aligned.push({
          char: expectedChars[i - 1],
          expectedPinyin: expSyllables[i - 1],
          expectedTone: expTones[i - 1],
          heardChar: spokenChars[j - 1],
          heardPinyin: spkPinyins[j - 1] || undefined,
          heardTone: spkPinyins[j - 1] ? spkTones[j - 1] : undefined,
          status: pair.status,
          matched: pair.status === 'exact',
        });
        i -= 1;
        j -= 1;
      } else if (i > 0 && (j === 0 || dir[i][j] === 1)) {
        aligned.push({
          char: expectedChars[i - 1],
          expectedPinyin: expSyllables[i - 1],
          expectedTone: expTones[i - 1],
          status: 'miss',
          matched: false,
        });
        i -= 1;
      } else {
        j -= 1;
      }
    }

    aligned.reverse();
    const score = Math.round((totalCredit / m) * 100);
    const result: DetailedSpokenChineseResult = {
      bestTranscript: raw.trim(),
      bestTranscriptPinyin: resolveHanziPinyin(raw.trim()),
      score,
      passed: score >= 75,
      syllables: aligned,
      summaryEs: buildSummaryEs(aligned),
    };

    if (!best || result.score > best.score) {
      best = result;
    }
  }

  return best!;
}

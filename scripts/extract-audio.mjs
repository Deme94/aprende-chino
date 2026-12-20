import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function normalizeAudioKey(text) {
  return String(text || '').trim().replace(/\s+/g, ' ');
}

function hashText(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 10);
}

const MALE_SPEAKERS = new Set([
  'david', 'lin', 'camarero', 'conductor', 'médico', 'jefe', 'casero', 'repartidor', 'transeúnte', 'vendedor',
]);

const tmpEntry = path.join(rootDir, 'scripts', '.tmp-entry.ts');
const tmpBundle = path.join(rootDir, 'scripts', '.tmp-bundle.cjs');

fs.writeFileSync(
  tmpEntry,
  `
export { ALL_LESSONS } from '../src/data/curriculum';
export { LEVEL_EXAMS } from '../src/data/exams';
export { TONE_GUIDE, MINIMAL_PAIR_SETS } from '../src/data/phonetics';
export { RADICAL_BANK, CLASSIFIER_BANK, CORE_STRUCTURES } from '../src/data/hanziLab';
export { ALL_VOCAB_BANK_ITEMS } from '../src/data/vocabBank';
export { TUTOR_SESSIONS } from '../src/data/tutorSessions';
export { ERROR_DETECTIVE_ITEMS } from '../src/data/errorDetective';
export { LISTENING_EXAMS, SPEAKING_EXAMS, WRITING_EXAMS } from '../src/data/skillExams';
`
);

try {
  execFileSync(
    path.join(rootDir, 'node_modules', '.bin', 'esbuild'),
    [tmpEntry, '--bundle', '--platform=node', '--format=cjs', `--outfile=${tmpBundle}`],
    { stdio: 'inherit' }
  );

  const data = await import(`file://${tmpBundle}`);
  const mod = data.default ?? data;

  const entries = new Map();
  const add = (raw, voice = 'zh-CN-XiaoxiaoNeural') => {
    const clean = normalizeAudioKey(raw);
    if (!clean) return;
    if (!entries.has(clean)) entries.set(clean, { text: clean, voice });
  };

  // 1. Lessons
  for (const lesson of mod.ALL_LESSONS) {
    for (const v of lesson.vocab) {
      add(v.hanzi, 'zh-CN-XiaoxiaoNeural');
      add(v.exampleHanzi, 'zh-CN-XiaoxiaoNeural');
    }
    for (const g of lesson.grammar) {
      for (const ex of g.examples) add(ex.hanzi, 'zh-CN-XiaoxiaoNeural');
    }
    lesson.dialogue.lines.forEach((line, idx) => {
      const sp = line.speaker.toLowerCase();
      const isMale = MALE_SPEAKERS.has(sp) || idx % 2 === 1;
      add(line.hanzi, isMale ? 'zh-CN-YunxiNeural' : 'zh-CN-XiaoxiaoNeural');
    });
    for (const ex of lesson.exercises) {
      if (ex.audioText) add(ex.audioText, 'zh-CN-YunxiNeural');
      if (ex.type === 'speaking') add(ex.targetHanzi, 'zh-CN-XiaoxiaoNeural');
      if (ex.type === 'dialogue-complete') add(ex.lineAHanzi, 'zh-CN-YunxiNeural');
      if (ex.type === 'matching') {
        for (const p of ex.pairs) if (p.speakLeft) add(p.left, 'zh-CN-XiaoxiaoNeural');
      }
    }
  }

  // 2. Full HSK Exams
  for (const exam of mod.LEVEL_EXAMS) {
    for (const l of exam.listening) add(l.audioText, 'zh-CN-YunxiNeural');
    add(exam.writing.sampleAnswerHanzi, 'zh-CN-XiaoxiaoNeural');
  }

  // 3. Phonetics & Tones
  for (const t of mod.TONE_GUIDE) add(t.exampleHanzi, 'zh-CN-XiaoxiaoNeural');
  for (const set of mod.MINIMAL_PAIR_SETS) {
    for (const p of set.pairs) {
      add(p.aHanzi, 'zh-CN-XiaoxiaoNeural');
      add(p.bHanzi, 'zh-CN-XiaoxiaoNeural');
    }
  }

  // 4. Hanzi Lab
  for (const r of mod.RADICAL_BANK) {
    for (const ex of r.examples) add(ex.hanzi, 'zh-CN-XiaoxiaoNeural');
  }
  for (const c of mod.CLASSIFIER_BANK) add(c.exampleHanzi.split(' / ')[0], 'zh-CN-XiaoxiaoNeural');
  for (const s of mod.CORE_STRUCTURES) add(s.exampleHanzi, 'zh-CN-XiaoxiaoNeural');
  for (const ch of ['你', '好', '中', '国', '人', '水', '火', '爱', '家', '茶']) {
    add(ch, 'zh-CN-XiaoxiaoNeural');
  }

  // 5. Vocab Bank (480)
  for (const item of mod.ALL_VOCAB_BANK_ITEMS) {
    add(item.hanzi, 'zh-CN-XiaoxiaoNeural');
    add(item.exampleHanzi, 'zh-CN-XiaoxiaoNeural');
  }

  // 6. Tutor phrases
  for (const s of mod.TUTOR_SESSIONS) {
    for (const ph of s.usefulPhrases) add(ph.hanzi, 'zh-CN-XiaoxiaoNeural');
  }

  // 7. Error detective corrections
  for (const item of mod.ERROR_DETECTIVE_ITEMS) add(item.correctedSentenceHanzi, 'zh-CN-XiaoxiaoNeural');

  // 8. 32 Skill exams
  mod.LISTENING_EXAMS.forEach((ex, idx) => {
    add(ex.audioScriptHanzi, idx % 2 === 0 ? 'zh-CN-XiaoxiaoNeural' : 'zh-CN-YunxiNeural');
  });
  for (const ex of mod.SPEAKING_EXAMS) {
    for (const t of ex.tasks) add(t.targetHanzi, 'zh-CN-XiaoxiaoNeural');
  }
  for (const ex of mod.WRITING_EXAMS) add(ex.sampleAnswerHanzi, 'zh-CN-XiaoxiaoNeural');

  const manifestList = [];
  for (const { text, voice } of entries.values()) {
    manifestList.push({ text, file: `${hashText(text)}.mp3`, voice });
  }

  const outJson = path.join(rootDir, 'scripts', 'audio-items.json');
  fs.writeFileSync(outJson, JSON.stringify(manifestList, null, 2));
  console.log(`Extracted ${manifestList.length} unique Mandarin audio clips to ${outJson}`);
} finally {
  fs.rmSync(tmpEntry, { force: true });
  fs.rmSync(tmpBundle, { force: true });
}

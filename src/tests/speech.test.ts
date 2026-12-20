import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createChineseRecognizer,
  normalizeAudioKey,
  rankChineseVoices,
  type RecognitionErrorCode,
} from '../utils/speech';

class MockSpeechRecognition {
  static instances: MockSpeechRecognition[] = [];
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onstart: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  onspeechstart: (() => void) | null = null;
  onnomatch: (() => void) | null = null;
  onresult: ((ev: unknown) => void) | null = null;
  onerror: ((ev: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  started = 0;
  stopped = 0;
  aborted = 0;

  constructor() {
    MockSpeechRecognition.instances.push(this);
  }

  start() {
    this.started += 1;
  }

  stop() {
    this.stopped += 1;
  }

  abort() {
    this.aborted += 1;
  }
}

const g = globalThis as unknown as { window?: Record<string, unknown> };
const originalWindow = g.window;

describe('Chinese speech helpers', () => {
  beforeEach(() => {
    MockSpeechRecognition.instances = [];
    g.window = {
      isSecureContext: true,
      SpeechRecognition: MockSpeechRecognition,
    };
  });

  afterEach(() => {
    g.window = originalWindow;
  });

  it('normalizes whitespace for audio manifest lookup', () => {
    expect(normalizeAudioKey('  你好   世界  ')).toBe('你好 世界');
  });

  it('ranks zh-CN neural Mandarin voices above others and excludes English/Spanish/Cantonese', () => {
    const mockVoices = [
      { name: 'Google US English', lang: 'en-US' },
      { name: 'Google español', lang: 'es-ES' },
      { name: 'Cantonese Hong Kong', lang: 'zh-HK' },
      { name: 'Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)', lang: 'zh-CN' },
    ] as SpeechSynthesisVoice[];

    const ranked = rankChineseVoices(mockVoices);
    expect(ranked[0].lang).toBe('zh-CN');
    expect(ranked.some((v) => v.lang === 'en-US')).toBe(false);
    expect(ranked.some((v) => v.lang === 'es-ES')).toBe(false);
  });

  it('aborts previously active recognizer when starting a second one', () => {
    const r1 = createChineseRecognizer({ onResult: () => {} });
    const r2 = createChineseRecognizer({ onResult: () => {} });

    r1.start();
    r2.start();

    expect(MockSpeechRecognition.instances[0].aborted).toBe(1);
    expect(MockSpeechRecognition.instances[1].started).toBe(1);
    r2.abort();
  });

  it('reports start-failed when onend fires without onstart', () => {
    const errors: RecognitionErrorCode[] = [];
    const r = createChineseRecognizer({
      onResult: () => {},
      onError: (code) => errors.push(code),
    });

    r.start();
    MockSpeechRecognition.instances[0].onend?.();

    expect(errors).toEqual(['start-failed']);
  });

  it('reports start-failed when aborted error fires before onstart', () => {
    const errors: RecognitionErrorCode[] = [];
    const r = createChineseRecognizer({
      onResult: () => {},
      onError: (code) => errors.push(code),
    });

    r.start();
    MockSpeechRecognition.instances[0].onerror?.({ error: 'aborted' });

    expect(errors).toEqual(['start-failed']);
  });

  it('delivers interim transcript on onend when no final result arrived', () => {
    const results: string[][] = [];
    const r = createChineseRecognizer({
      onResult: (alts) => results.push(alts),
    });

    r.start();
    const inst = MockSpeechRecognition.instances[0];
    inst.onresult?.({
      resultIndex: 0,
      results: {
        length: 1,
        0: {
          isFinal: false,
          length: 1,
          0: { transcript: '你好' },
        },
      },
    });
    inst.onend?.();

    expect(results).toEqual([['你好']]);
  });

  it('reports insecure-context when page is not served over HTTPS', () => {
    g.window = {
      isSecureContext: false,
      SpeechRecognition: MockSpeechRecognition,
    };
    const errors: RecognitionErrorCode[] = [];
    const r = createChineseRecognizer({
      onResult: () => {},
      onError: (code) => errors.push(code),
    });

    r.start();

    expect(errors).toEqual(['insecure-context']);
    expect(MockSpeechRecognition.instances[0].started).toBe(0);
  });

  it('reports no-speech when onend fires after onstart with no transcript', () => {
    const errors: RecognitionErrorCode[] = [];
    const r = createChineseRecognizer({
      onResult: () => {},
      onError: (code) => errors.push(code),
    });

    r.start();
    const inst = MockSpeechRecognition.instances[0];
    inst.onstart?.();
    inst.onend?.();

    expect(errors).toEqual(['no-speech']);
  });

  it('reports no-match when onnomatch fires before onend', () => {
    const errors: RecognitionErrorCode[] = [];
    const r = createChineseRecognizer({
      onResult: () => {},
      onError: (code) => errors.push(code),
    });

    r.start();
    const inst = MockSpeechRecognition.instances[0];
    inst.onstart?.();
    inst.onnomatch?.();
    inst.onend?.();

    expect(errors).toEqual(['no-match']);
  });

  it('combines multi-segment final results cleanly without dropping earlier clauses', () => {
    const results: string[][] = [];
    const r = createChineseRecognizer({
      onResult: (alts) => results.push(alts),
    });

    r.start();
    const inst = MockSpeechRecognition.instances[0];
    inst.onresult?.({
      resultIndex: 1,
      results: {
        length: 2,
        0: { isFinal: true, length: 1, 0: { transcript: '你好！' } },
        1: { isFinal: true, length: 1, 0: { transcript: '请进' } },
      },
    });

    expect(results).toEqual([['你好！请进']]);
  });
});

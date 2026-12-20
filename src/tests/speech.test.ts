import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createChineseRecognizer,
  isCloudSttFallbackError,
  normalizeAudioKey,
  rankChineseVoices,
  resetCloudSttAvailability,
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
    resetCloudSttAvailability();
    g.window = {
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

  it('classifies cloud STT fallback errors accurately', () => {
    expect(isCloudSttFallbackError('network')).toBe(true);
    expect(isCloudSttFallbackError('service-not-allowed')).toBe(true);
    expect(isCloudSttFallbackError('start-failed')).toBe(true);
    expect(isCloudSttFallbackError('unsupported')).toBe(true);
    expect(isCloudSttFallbackError('language-not-supported')).toBe(true);
    expect(isCloudSttFallbackError('not-allowed')).toBe(false);
    expect(isCloudSttFallbackError('no-speech')).toBe(false);
  });
});

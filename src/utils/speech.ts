import { AUDIO_MANIFEST } from '../data/audioManifest';

export interface SpeakOptions {
  rate?: number;
  voiceURI?: string;
  engine?: 'native' | 'browser';
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason?: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function normalizeAudioKey(text: string): string {
  return String(text || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function getNativeAudioUrl(text: string): string | null {
  const key = normalizeAudioKey(text);
  const file = AUDIO_MANIFEST[key];
  if (!file) return null;
  const base = import.meta.env?.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}audio/${file}`;
}

export function isTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (typeof Audio !== 'undefined' || 'speechSynthesis' in window)
  );
}

export function isBrowserSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function normLang(lang: string): string {
  return (lang || '').replace('_', '-').toLowerCase();
}

export function rankChineseVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice): number => {
    const lang = normLang(v.lang);
    const name = v.name.toLowerCase();
    let s = 0;

    if (lang === 'zh-cn' || lang === 'cmn-hans-cn' || lang === 'zh-hans-cn') s += 100;
    else if (lang.startsWith('zh-sg') || lang.startsWith('zh-hans')) s += 75;
    else if (lang.startsWith('zh-tw') || lang.startsWith('zh-hant')) s += 45;
    else if (lang.startsWith('zh')) s += 30;
    else return -1;

    if (
      name.includes('natural') ||
      name.includes('neural') ||
      name.includes('xiaoxiao') ||
      name.includes('yunxi') ||
      name.includes('tingting') ||
      name.includes('google 普通话') ||
      name.includes('google mandarin')
    ) {
      s += 40;
    }
    if (name.includes('mandarin') || name.includes('putonghua') || name.includes('普通话')) {
      s += 25;
    }
    if (name.includes('cantonese') || name.includes('yue') || name.includes('粤语') || name.includes('hong kong')) {
      s -= 60;
    }
    return s;
  };

  return voices
    .map((v) => ({ v, s: score(v) }))
    .filter((item) => item.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((item) => item.v);
}

export function getChineseVoices(): SpeechSynthesisVoice[] {
  if (!isBrowserSpeechSupported()) return [];
  return rankChineseVoices(window.speechSynthesis.getVoices());
}

export function hasNativeZhVoice(preferredURI?: string): boolean {
  const voices = getChineseVoices();
  if (preferredURI && voices.some((v) => v.voiceURI === preferredURI)) return true;
  return voices.some((v) => normLang(v.lang).startsWith('zh-cn') || normLang(v.lang).startsWith('zh-hans'));
}

let activeAudio: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (isBrowserSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function speakWithBrowserSynthesis(text: string, options: SpeakOptions): void {
  if (!isBrowserSpeechSupported()) {
    options.onError?.('no-zh-voice');
    return;
  }

  const voices = getChineseVoices();
  let chosen: SpeechSynthesisVoice | undefined;
  if (options.voiceURI) {
    chosen = voices.find((v) => v.voiceURI === options.voiceURI);
  }
  if (!chosen) {
    chosen = voices[0];
  }

  // Strictly avoid reading Chinese with an English/Spanish voice
  if (!chosen) {
    options.onError?.('no-zh-voice');
    return;
  }

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = normLang(chosen.lang) || 'zh-CN';
  utter.voice = chosen;
  utter.rate = options.rate ?? 1.0;

  utter.onstart = () => options.onStart?.();
  utter.onend = () => options.onEnd?.();
  utter.onerror = (ev) => options.onError?.(ev.error || 'synthesis-error');

  try {
    window.speechSynthesis.speak(utter);
  } catch {
    options.onError?.('synthesis-error');
  }
}

export function speakChinese(text: string, options: SpeakOptions = {}): void {
  const clean = normalizeAudioKey(text);
  if (!clean) {
    options.onEnd?.();
    return;
  }

  stopSpeaking();

  const useNative = options.engine !== 'browser';
  const nativeUrl = useNative ? getNativeAudioUrl(clean) : null;

  if (nativeUrl && typeof Audio !== 'undefined') {
    const audio = new Audio(nativeUrl);
    const rate = options.rate ?? 1.0;
    audio.playbackRate = rate;
    if ('preservesPitch' in audio) {
      (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
    }
    activeAudio = audio;

    audio.onplay = () => options.onStart?.();
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      options.onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      speakWithBrowserSynthesis(clean, options);
    };

    audio.play().catch(() => {
      if (activeAudio === audio) activeAudio = null;
      speakWithBrowserSynthesis(clean, options);
    });
    return;
  }

  speakWithBrowserSynthesis(clean, options);
}

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface RecognizerController {
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function createChineseRecognizer(handlers: {
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onResult: (alternatives: string[]) => void;
  onError?: (errorCode: string) => void;
  onEnd?: () => void;
}): RecognizerController {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    return {
      start: () => handlers.onError?.('unsupported'),
      stop: () => {},
      abort: () => {},
    };
  }

  const rec = new Ctor();
  rec.lang = 'zh-CN';
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 4;

  let delivered = false;

  rec.onstart = () => handlers.onStart?.();

  rec.onresult = (event) => {
    let interim = '';
    const finalAlts: string[] = [];

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        for (let j = 0; j < res.length; j++) {
          const t = res[j]?.transcript;
          if (t) finalAlts.push(t);
        }
      } else {
        interim += res[0]?.transcript ?? '';
      }
    }

    if (interim) handlers.onInterim?.(interim);
    if (finalAlts.length > 0) {
      delivered = true;
      handlers.onResult(finalAlts);
    }
  };

  rec.onerror = (event) => {
    handlers.onError?.(event.error || 'unknown');
  };

  rec.onend = () => {
    if (!delivered) {
      handlers.onEnd?.();
    } else {
      handlers.onEnd?.();
    }
  };

  return {
    start: () => {
      delivered = false;
      try {
        rec.start();
      } catch {
        handlers.onError?.('start-failed');
      }
    },
    stop: () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    },
    abort: () => {
      try {
        rec.abort();
      } catch {
        // ignore
      }
    },
  };
}

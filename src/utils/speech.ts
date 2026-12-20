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

export type RecognitionErrorCode =
  | 'not-allowed'
  | 'service-not-allowed'
  | 'audio-capture'
  | 'no-speech'
  | 'network'
  | 'language-not-supported'
  | 'insecure-context'
  | 'unsupported'
  | 'aborted'
  | 'start-failed'
  | 'unknown';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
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
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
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

export function isIosNonSafariBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /CriOS|FxiOS|EdgiOS|OPiOS/i.test(navigator.userAgent);
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface RecognizerController {
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export async function requestMicrophonePermission(): Promise<
  'granted' | 'denied' | 'no-mic' | 'unsupported'
> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // ignore
      }
    });
    return 'granted';
  } catch (err) {
    const name =
      err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
    if (
      name === 'NotFoundError' ||
      name === 'DevicesNotFoundError' ||
      name === 'NotReadableError' ||
      name === 'OverconstrainedError'
    ) {
      return 'no-mic';
    }
    return 'denied';
  }
}

let activeRecognizer: RecognizerController | null = null;

function mapRecognitionError(raw: string): RecognitionErrorCode {
  if (
    raw === 'not-allowed' ||
    raw === 'service-not-allowed' ||
    raw === 'audio-capture' ||
    raw === 'no-speech' ||
    raw === 'network' ||
    raw === 'language-not-supported' ||
    raw === 'aborted'
  ) {
    return raw;
  }
  return 'unknown';
}

export function createChineseRecognizer(handlers: {
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onResult: (alternatives: string[]) => void;
  onError?: (errorCode: RecognitionErrorCode, rawError?: string) => void;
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
  rec.maxAlternatives = 1;

  let started = false;
  let delivered = false;
  let hadError = false;
  let userStopped = false;
  let lastInterim = '';

  const markStarted = () => {
    if (!started) {
      started = true;
      handlers.onStart?.();
    }
  };

  rec.onstart = markStarted;
  rec.onaudiostart = markStarted;
  rec.onspeechstart = markStarted;

  rec.onresult = (event) => {
    markStarted();
    let interim = '';
    const finalAlts: string[] = [];

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        for (let j = 0; j < res.length; j++) {
          const t = res[j]?.transcript?.trim();
          if (t) finalAlts.push(t);
        }
      } else {
        interim += res[0]?.transcript ?? '';
      }
    }

    const cleanInterim = interim.trim();
    if (cleanInterim) {
      lastInterim = cleanInterim;
      handlers.onInterim?.(cleanInterim);
    }
    if (finalAlts.length > 0) {
      delivered = true;
      handlers.onResult(finalAlts);
    }
  };

  rec.onerror = (event) => {
    const raw = event.error || 'unknown';
    const mapped = mapRecognitionError(raw);
    if (mapped === 'aborted' && userStopped) {
      return;
    }
    hadError = true;
    if (mapped === 'aborted' && !started && !userStopped) {
      handlers.onError?.('start-failed', raw);
      return;
    }
    handlers.onError?.(mapped, raw);
  };

  const controller: RecognizerController = {
    start: () => {
      if (typeof window !== 'undefined' && window.isSecureContext === false) {
        handlers.onError?.('insecure-context');
        return;
      }

      stopSpeaking();
      if (activeRecognizer && activeRecognizer !== controller) {
        activeRecognizer.abort();
      }
      activeRecognizer = controller;

      started = false;
      delivered = false;
      hadError = false;
      userStopped = false;
      lastInterim = '';

      try {
        rec.start();
      } catch (err) {
        if (activeRecognizer === controller) activeRecognizer = null;
        hadError = true;
        const raw = err instanceof Error ? err.message : undefined;
        handlers.onError?.('start-failed', raw);
      }
    },
    stop: () => {
      userStopped = true;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    },
    abort: () => {
      userStopped = true;
      if (activeRecognizer === controller) activeRecognizer = null;
      try {
        rec.abort();
      } catch {
        // ignore
      }
    },
  };

  rec.onend = () => {
    if (activeRecognizer === controller) activeRecognizer = null;
    if (!delivered && lastInterim.trim().length > 0) {
      delivered = true;
      handlers.onResult([lastInterim.trim()]);
    } else if (!started && !hadError && !delivered && !userStopped) {
      hadError = true;
      handlers.onError?.('start-failed');
    }
    handlers.onEnd?.();
  };

  return controller;
}

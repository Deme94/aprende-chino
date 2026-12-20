export type MicRecorderErrorCode =
  | 'unsupported'
  | 'not-allowed'
  | 'no-mic'
  | 'recording-failed';

export interface MicRecorderController {
  start: () => Promise<void>;
  stop: () => void;
  abort: () => void;
}

export interface MicRecorderHandlers {
  onStart?: () => void;
  onLevel?: (level: number) => void;
  onComplete: (audioUrl: string, durationMs: number) => void;
  onError?: (code: MicRecorderErrorCode) => void;
  onEnd?: () => void;
  maxDurationMs?: number;
}

let activeRecorder: MicRecorderController | null = null;

export function isMicRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  return candidates.find((type) => {
    try {
      return MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  });
}

function mapMediaError(err: unknown): MicRecorderErrorCode {
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'not-allowed';
  }
  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'NotReadableError' ||
    name === 'OverconstrainedError'
  ) {
    return 'no-mic';
  }
  return 'recording-failed';
}

export function createMicRecorder(handlers: MicRecorderHandlers): MicRecorderController {
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let rafId: number | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;
  let chunks: BlobPart[] = [];
  let startedAt = 0;
  let aborted = false;
  let ended = false;

  const cleanup = () => {
    if (maxTimer !== null) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
    if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (audioCtx) {
      try {
        void audioCtx.close();
      } catch {
        // ignore
      }
      audioCtx = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      stream = null;
    }
    handlers.onLevel?.(0);
    if (activeRecorder === controller) {
      activeRecorder = null;
    }
  };

  const finishEnd = () => {
    if (ended) return;
    ended = true;
    cleanup();
    handlers.onEnd?.();
  };

  const controller: MicRecorderController = {
    start: async () => {
      if (!isMicRecordingSupported()) {
        handlers.onError?.('unsupported');
        return;
      }

      if (activeRecorder && activeRecorder !== controller) {
        activeRecorder.abort();
      }
      activeRecorder = controller;
      aborted = false;
      ended = false;
      chunks = [];

      let nextStream: MediaStream;
      try {
        nextStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        if (!aborted) {
          handlers.onError?.(mapMediaError(err));
        }
        finishEnd();
        return;
      }

      if (aborted) {
        nextStream.getTracks().forEach((t) => t.stop());
        finishEnd();
        return;
      }

      stream = nextStream;

      // Optional live volume meter via AudioContext + AnalyserNode
      try {
        const win = window as unknown as {
          AudioContext?: typeof AudioContext;
          webkitAudioContext?: typeof AudioContext;
        };
        const AudioCtxCtor = win.AudioContext ?? win.webkitAudioContext;
        if (AudioCtxCtor && typeof requestAnimationFrame !== 'undefined') {
          const ctx = new AudioCtxCtor();
          audioCtx = ctx;
          const source = ctx.createMediaStreamSource(nextStream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            if (aborted || ended) return;
            analyser.getByteTimeDomainData(data);
            let sumSq = 0;
            for (let i = 0; i < data.length; i++) {
              const norm = (data[i] - 128) / 128;
              sumSq += norm * norm;
            }
            const rms = Math.sqrt(sumSq / data.length);
            const scaled = Math.min(100, Math.round(rms * 280));
            handlers.onLevel?.(scaled);
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
      } catch {
        // Metering is optional; continue recording without it.
      }

      try {
        const mimeType = pickSupportedMimeType();
        const mediaRecorder = mimeType
          ? new MediaRecorder(nextStream, { mimeType })
          : new MediaRecorder(nextStream);
        recorder = mediaRecorder;

        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        mediaRecorder.onerror = () => {
          if (!aborted) {
            handlers.onError?.('recording-failed');
          }
          finishEnd();
        };

        mediaRecorder.onstop = () => {
          const durationMs = startedAt > 0 ? Math.max(0, Date.now() - startedAt) : 0;
          const blobType = mediaRecorder.mimeType || mimeType || 'audio/webm';
          if (!aborted && chunks.length > 0 && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            const blob = new Blob(chunks, { type: blobType });
            const url = URL.createObjectURL(blob);
            cleanup();
            ended = true;
            handlers.onComplete(url, durationMs);
            handlers.onEnd?.();
            return;
          }
          finishEnd();
        };

        startedAt = Date.now();
        mediaRecorder.start();
        handlers.onStart?.();

        const maxDurationMs = handlers.maxDurationMs ?? 12000;
        maxTimer = setTimeout(() => {
          controller.stop();
        }, maxDurationMs);
      } catch {
        if (!aborted) {
          handlers.onError?.('recording-failed');
        }
        finishEnd();
      }
    },

    stop: () => {
      if (maxTimer !== null) {
        clearTimeout(maxTimer);
        maxTimer = null;
      }
      if (recorder && recorder.state === 'recording') {
        try {
          recorder.stop();
          return;
        } catch {
          // fall through to cleanup
        }
      }
      finishEnd();
    },

    abort: () => {
      aborted = true;
      if (maxTimer !== null) {
        clearTimeout(maxTimer);
        maxTimer = null;
      }
      if (recorder && recorder.state === 'recording') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      finishEnd();
    },
  };

  return controller;
}

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!sharedCtx) sharedCtx = new Ctor();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // ignore audio synthesis failures
  }
}

export function playCorrectChime(enabled = true): void {
  if (!enabled) return;
  playTone(587.33, 0.14, 'triangle', 0.09, 0);
  playTone(880, 0.22, 'triangle', 0.08, 0.08);
}

export function playComboChime(combo: number, enabled = true): void {
  if (!enabled) return;
  const base = Math.min(784, 523.25 + combo * 32);
  playTone(base, 0.12, 'triangle', 0.09, 0);
  playTone(base * 1.25, 0.16, 'triangle', 0.09, 0.06);
  playTone(base * 1.5, 0.22, 'sine', 0.08, 0.12);
}

export function playWrongThud(enabled = true): void {
  if (!enabled) return;
  playTone(220, 0.18, 'sawtooth', 0.045, 0);
  playTone(174.61, 0.24, 'sawtooth', 0.04, 0.08);
}

export function playFanfare(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0.16, 'triangle', 0.09, 0);
  playTone(659.25, 0.16, 'triangle', 0.09, 0.1);
  playTone(783.99, 0.16, 'triangle', 0.09, 0.2);
  playTone(1046.5, 0.38, 'triangle', 0.1, 0.3);
}

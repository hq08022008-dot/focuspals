let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

/**
 * Plays a warm harmonic chime when a focus or break interval completes.
 */
export function playCompletionChime(kind: 'focus' | 'break' = 'focus'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (kind === 'focus') {
    // Gentle C5 -> E5 -> G5 -> C6 soft bell progression
    playTone(ctx, 523.25, now, 1.1, 0.14, 'sine');
    playTone(ctx, 659.25, now + 0.16, 1.1, 0.12, 'sine');
    playTone(ctx, 783.99, now + 0.32, 1.3, 0.12, 'sine');
    playTone(ctx, 1046.5, now + 0.5, 1.6, 0.09, 'triangle');
  } else {
    // Crisp two-note D5 -> A5 break-complete chime
    playTone(ctx, 587.33, now, 0.8, 0.12, 'sine');
    playTone(ctx, 880.0, now + 0.18, 1.1, 0.11, 'sine');
  }
}

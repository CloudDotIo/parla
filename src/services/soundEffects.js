/**
 * Dezente, warme Audio-Feedback-Töne via Web Audio API.
 * Keine externen Audio-Dateien nötig; schlägt still fehl, wenn nicht unterstützt.
 */

let audioCtx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(ctx, freq, startOffset, duration, gainPeak = 0.08, type = 'sine') {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSoundEffect(kind, enabled = true) {
  if (!enabled) return;
  try {
    const ctx = getContext();
    if (!ctx) return;

    if (kind === 'correct') {
      playTone(ctx, 523.25, 0, 0.14, 0.07, 'triangle'); // C5
      playTone(ctx, 659.25, 0.07, 0.2, 0.07, 'triangle'); // E5
    } else if (kind === 'incorrect') {
      playTone(ctx, 240, 0, 0.16, 0.06, 'sine');
      playTone(ctx, 196, 0.08, 0.2, 0.06, 'sine');
    } else if (kind === 'complete') {
      playTone(ctx, 523.25, 0, 0.16, 0.07, 'triangle');
      playTone(ctx, 659.25, 0.09, 0.16, 0.07, 'triangle');
      playTone(ctx, 783.99, 0.18, 0.28, 0.08, 'triangle');
    }
  } catch {
    // Still ignorieren, falls Browser Audio blockiert
  }
}

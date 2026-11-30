/**
 * Warme, musikalische Micro-Sound-Effekte (Web Audio API) + optionale subtile Haptik.
 * Keine externen Audio-Dateien nötig; schlägt still fehl, wenn Browser Audio/Vibration blockiert.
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

function playTone(ctx, freq, startOffset, duration, gainPeak = 0.075, type = 'triangle') {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Dezentes haptisches Feedback auf unterstützten Mobilgeräten (Android/PWA).
 */
export function triggerHaptic(kind, enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    if (kind === 'tap') navigator.vibrate(8);
    else if (kind === 'flip') navigator.vibrate(10);
    else if (kind === 'correct') navigator.vibrate([12, 32, 16]);
    else if (kind === 'incorrect') navigator.vibrate(24);
    else if (kind === 'complete') navigator.vibrate([14, 36, 14, 36, 26]);
    else if (kind === 'levelUp') navigator.vibrate([16, 30, 18, 30, 36]);
  } catch {
    // Still ignorieren
  }
}

// Sanft ansteigende Dur-Intervalle für wachsende Kombos (C-Dur / G-Dur Marimba-Gefühl)
const COMBO_NOTES = [
  [523.25, 659.25], // Combo 1: C5 -> E5
  [587.33, 739.99], // Combo 2: D5 -> F#5
  [659.25, 783.99], // Combo 3: E5 -> G5
  [698.46, 880.0], // Combo 4: F5 -> A5
  [783.99, 987.77, 1174.66], // Combo 5+: G5 -> B5 -> D6
];

export function playSoundEffect(kind, enabled = true, options = {}) {
  if (!enabled) return;
  triggerHaptic(kind, enabled);

  try {
    const ctx = getContext();
    if (!ctx) return;

    if (kind === 'tap') {
      // Kurzer, warmer Holz-Klick für Wortbausteine
      playTone(ctx, 420, 0, 0.045, 0.032, 'sine');
      return;
    }

    if (kind === 'flip') {
      // Sanftes Karten-Umdrehen
      playTone(ctx, 340, 0, 0.055, 0.028, 'sine');
      playTone(ctx, 460, 0.035, 0.06, 0.025, 'sine');
      return;
    }

    if (kind === 'correct') {
      const comboIdx = Math.max(0, Math.min(COMBO_NOTES.length - 1, (options.combo || 1) - 1));
      const notes = COMBO_NOTES[comboIdx];
      notes.forEach((freq, i) => {
        playTone(ctx, freq, i * 0.065, i === notes.length - 1 ? 0.22 : 0.14, 0.07, 'triangle');
      });
      return;
    }

    if (kind === 'mastered') {
      // Kleiner belohnender Doppel-Ping beim Meistern einer Karte
      playTone(ctx, 659.25, 0, 0.14, 0.065, 'triangle');
      playTone(ctx, 880.0, 0.075, 0.24, 0.07, 'triangle');
      return;
    }

    if (kind === 'incorrect') {
      playTone(ctx, 240, 0, 0.15, 0.055, 'sine');
      playTone(ctx, 196, 0.075, 0.19, 0.055, 'sine');
      return;
    }

    if (kind === 'complete') {
      playTone(ctx, 523.25, 0, 0.16, 0.07, 'triangle'); // C5
      playTone(ctx, 659.25, 0.085, 0.16, 0.07, 'triangle'); // E5
      playTone(ctx, 783.99, 0.17, 0.18, 0.075, 'triangle'); // G5
      playTone(ctx, 1046.5, 0.26, 0.34, 0.075, 'triangle'); // C6
      return;
    }

    if (kind === 'levelUp') {
      // Warmer 5-Ton-Aufstieg für Level-Up / Rang-Aufstieg
      playTone(ctx, 523.25, 0, 0.14, 0.065, 'triangle');
      playTone(ctx, 659.25, 0.075, 0.14, 0.065, 'triangle');
      playTone(ctx, 783.99, 0.15, 0.16, 0.07, 'triangle');
      playTone(ctx, 987.77, 0.225, 0.18, 0.07, 'triangle');
      playTone(ctx, 1046.5, 0.31, 0.42, 0.085, 'triangle');
    }
  } catch {
    // Still ignorieren, falls Browser Audio blockiert
  }
}

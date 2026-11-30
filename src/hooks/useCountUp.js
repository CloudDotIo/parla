import { useState, useEffect } from 'react';

/**
 * Zählt eine Zahl weich (cubic ease-out) von `from` auf `target` hoch.
 * Respektiert `prefers-reduced-motion` und blockiert keine Nutzer-Interaktion.
 */
export function useCountUp(target, { from = 0, duration = 680, delay = 120 } = {}) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [value, setValue] = useState(prefersReduced ? target : from);

  useEffect(() => {
    if (prefersReduced || from === target) {
      return undefined;
    }

    let frameId = null;
    let startTime = null;

    const timerId = setTimeout(() => {
      const step = (timestamp) => {
        if (startTime === null) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const t = Math.min(1, elapsed / duration);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - t, 3);
        const current = Math.round(from + (target - from) * eased);
        setValue(current);

        if (t < 1) {
          frameId = requestAnimationFrame(step);
        }
      };

      frameId = requestAnimationFrame(step);
    }, delay);

    return () => {
      clearTimeout(timerId);
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [target, from, duration, delay, prefersReduced]);

  return prefersReduced || from === target ? target : value;
}

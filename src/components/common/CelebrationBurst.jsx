/**
 * Leichtgewichtiger, rein CSS-basierter Konfetti- & Ring-Burst in warmen
 * mediterranen Pigmentfarben (kein greller Neon-Effekt, deterministische Geometrie).
 *
 * Varianten:
 * - 'micro': kompakter 8-Partikel-Impuls (z. B. bei richtiger Antwort)
 * - 'celebrate': eleganter 16-Partikel-Burst beim Lektions-/Deck-Abschluss
 * - 'grand': festlicher 22-Partikel-Burst bei Level-Up oder Rang-Aufstieg
 */

const MICRO_PARTICLES = [
  { x: -34, y: -28, r: -35, c: '#3B7347', d: 0, s: 6, shape: 'dot' },
  { x: 36, y: -24, r: 45, c: '#D69B33', d: 20, s: 6, shape: 'pill' },
  { x: -42, y: 8, r: -60, c: '#C25238', d: 30, s: 5, shape: 'dot' },
  { x: 40, y: 12, r: 70, c: '#4E925C', d: 15, s: 6, shape: 'pill' },
  { x: -16, y: -40, r: 20, c: '#E3A74E', d: 25, s: 5, shape: 'dot' },
  { x: 18, y: -38, r: -25, c: '#3B7347', d: 10, s: 6, shape: 'dot' },
  { x: -24, y: 30, r: 40, c: '#D69B33', d: 35, s: 5, shape: 'pill' },
  { x: 26, y: 28, r: -45, c: '#C25238', d: 20, s: 5, shape: 'dot' },
];

const CELEBRATE_PARTICLES = [
  { x: -96, y: -74, r: -140, c: '#C25238', d: 0, s: 8, shape: 'pill' },
  { x: -64, y: -102, r: 85, c: '#3B7347', d: 25, s: 7, shape: 'dot' },
  { x: -28, y: -116, r: -60, c: '#D69B33', d: 40, s: 9, shape: 'pill' },
  { x: 18, y: -112, r: 120, c: '#4E925C', d: 15, s: 7, shape: 'dot' },
  { x: 62, y: -98, r: -95, c: '#C25238', d: 30, s: 9, shape: 'pill' },
  { x: 98, y: -72, r: 150, c: '#E3A74E', d: 10, s: 8, shape: 'pill' },
  { x: -112, y: -22, r: -110, c: '#D69B33', d: 50, s: 7, shape: 'dot' },
  { x: 114, y: -18, r: 105, c: '#3B7347', d: 45, s: 7, shape: 'dot' },
  { x: -92, y: 36, r: 75, c: '#2E5C86', d: 60, s: 8, shape: 'pill' },
  { x: 94, y: 32, r: -80, c: '#C25238', d: 55, s: 8, shape: 'pill' },
  { x: -54, y: -56, r: 45, c: '#E3A74E', d: 20, s: 6, shape: 'dot' },
  { x: 52, y: -58, r: -55, c: '#4E925C', d: 35, s: 6, shape: 'dot' },
  { x: -42, y: 66, r: -120, c: '#3B7347', d: 70, s: 7, shape: 'pill' },
  { x: 46, y: 64, r: 130, c: '#D69B33', d: 65, s: 7, shape: 'pill' },
  { x: 0, y: -88, r: 30, c: '#C25238', d: 15, s: 8, shape: 'dot' },
  { x: 0, y: 74, r: -40, c: '#2E5C86', d: 75, s: 6, shape: 'dot' },
];

const GRAND_EXTRA = [
  { x: -126, y: -56, r: -175, c: '#E3A74E', d: 40, s: 9, shape: 'pill' },
  { x: 126, y: -52, r: 175, c: '#E3A74E', d: 45, s: 9, shape: 'pill' },
  { x: -82, y: -124, r: 135, c: '#D69B33', d: 60, s: 8, shape: 'pill' },
  { x: 82, y: -122, r: -135, c: '#D69B33', d: 55, s: 8, shape: 'pill' },
  { x: -16, y: -134, r: 90, c: '#C25238', d: 70, s: 7, shape: 'dot' },
  { x: 22, y: -132, r: -90, c: '#4E925C', d: 65, s: 7, shape: 'dot' },
];

export function CelebrationBurst({ variant = 'celebrate' }) {
  const particles =
    variant === 'micro'
      ? MICRO_PARTICLES
      : variant === 'grand'
        ? [...CELEBRATE_PARTICLES, ...GRAND_EXTRA]
        : CELEBRATE_PARTICLES;

  return (
    <span className={`burst-origin burst-origin--${variant}`} aria-hidden="true">
      <span className="burst-ring" />
      {particles.map((p, idx) => (
        <span
          key={idx}
          className={`burst-particle burst-particle--${p.shape}`}
          style={{
            '--tx': `${p.x}px`,
            '--ty': `${p.y}px`,
            '--rot': `${p.r}deg`,
            '--delay': `${p.d}ms`,
            '--size': `${p.s}px`,
            backgroundColor: p.c,
          }}
        />
      ))}
    </span>
  );
}

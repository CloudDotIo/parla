/**
 * Sprachunabhängige Gamification-Engine:
 * - Level-Kurve aus XP
 * - Skill-basiertes Elo-System mit Etappen-Skalierung & Anti-Farming-Kurve
 * - Liga-/Rang-Zuordnung (Bronze, Silber, Gold, Platin, Diamant)
 * - Sanfter Streak-Multiplikator (1.0x bis 1.25x)
 * - Tägliche Mini-Quests
 */

export const INITIAL_ELO = 800;
export const MIN_ELO = 700;

export const DEFAULT_RANKS = [
  { id: 'bronze', name: 'Bronze', nativeName: 'Bronzo', minElo: 0, minLevel: 1 },
  { id: 'silver', name: 'Silber', nativeName: 'Argento', minElo: 950, minLevel: 5 },
  { id: 'gold', name: 'Gold', nativeName: 'Oro', minElo: 1150, minLevel: 10 },
  { id: 'platinum', name: 'Platin', nativeName: 'Platino', minElo: 1380, minLevel: 15 },
  { id: 'diamond', name: 'Diamant', nativeName: 'Diamante', minElo: 1620, minLevel: 20 },
];

/**
 * Benötigte XP für den Aufstieg von `level` nach `level + 1`.
 * Sanft ansteigend: Lv1->2 = 120 XP, Lv2->3 = 155 XP, Lv5->6 = 260 XP ...
 */
export function getXpForLevelStep(level) {
  return 120 + (level - 1) * 35;
}

export function calculateLevel(totalXp = 0) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  let stepCost = getXpForLevelStep(level);

  while (remaining >= stepCost) {
    remaining -= stepCost;
    level += 1;
    stepCost = getXpForLevelStep(level);
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: stepCost,
    progressPercent: Math.min(100, Math.round((remaining / stepCost) * 100)),
  };
}

/**
 * Ermittelt den aktuellen Rang primär anhand des Skill-Elo (kein XP-Farming möglich).
 */
export function getRankInfo(elo = INITIAL_ELO, ranks = DEFAULT_RANKS) {
  const sorted = [...ranks].sort((a, b) => a.minElo - b.minElo);
  let currentIndex = 0;

  for (let i = 0; i < sorted.length; i++) {
    if (elo >= sorted[i].minElo) {
      currentIndex = i;
    }
  }

  const current = sorted[currentIndex];
  const next = sorted[currentIndex + 1] || null;

  if (!next) {
    return {
      current,
      next: null,
      eloToNext: 0,
      progressPercent: 100,
    };
  }

  const floor = current.id === 'bronze' ? INITIAL_ELO : current.minElo;
  const span = Math.max(1, next.minElo - floor);
  const progress = Math.max(0, Math.min(100, Math.round(((elo - floor) / span) * 100)));

  return {
    current,
    next,
    eloToNext: Math.max(0, next.minElo - elo),
    progressPercent: progress,
  };
}

/**
 * Sanfter Streak-Bonus für tägliches Dranbleiben.
 */
export function getStreakMultiplier(streak = 0) {
  if (streak >= 20) return { multiplier: 1.25, label: '1,25×' };
  if (streak >= 10) return { multiplier: 1.2, label: '1,2×' };
  if (streak >= 5) return { multiplier: 1.15, label: '1,15×' };
  if (streak >= 2) return { multiplier: 1.1, label: '1,1×' };
  return { multiplier: 1.0, label: '1,0×' };
}

/**
 * Etappen-Skalierung: spätere Etappen & Boss-Szenarien bringen deutlich mehr XP
 * und haben ein höheres Ziel-Elo.
 */
const TIER_BASE_XP = {
  1: 100,
  2: 145,
  3: 195,
  4: 250,
};

const TIER_TARGET_ELO = {
  1: 960,
  2: 1170,
  3: 1400,
  4: 1660,
};

/**
 * Anti-Farming-Faktor abhängig davon, wie oft diese Lektion schon abgeschlossen wurde.
 * 0 vorherige Abschlüsse (neu): 100%
 * 1 vorheriger Abschluss (2. Mal): 55%
 * 2 vorherige Abschlüsse (3. Mal): 25%
 * 3+ vorherige Abschlüsse (4.+ Mal): 10%
 */
export function getRepeatXpFactor(priorCompletions = 0) {
  if (priorCompletions <= 0) return 1.0;
  if (priorCompletions === 1) return 0.55;
  if (priorCompletions === 2) return 0.25;
  return 0.1;
}

/**
 * Berechnet XP- und Elo-Änderung für eine abgeschlossene Lektion.
 */
export function calculateLessonReward({
  tier = 1,
  isBoss = false,
  isSpecial = false,
  priorCompletions = 0,
  accuracy = 100,
  reviewedMistakes = false,
  currentElo = INITIAL_ELO,
  streak = 0,
}) {
  const clampedTier = Math.max(1, Math.min(4, tier || 1));
  const rawBaseXp = isSpecial
    ? 115
    : (TIER_BASE_XP[clampedTier] || 120) + (isBoss ? 55 : 0);

  const repeatFactor = getRepeatXpFactor(priorCompletions);
  const accuracyBonus = accuracy === 100 && priorCompletions === 0 ? 20 : 0;
  const reviewBonus = reviewedMistakes ? 20 : 0;
  const { multiplier, label: streakMultiplierLabel } = getStreakMultiplier(streak);

  const subtotalXp = Math.round(rawBaseXp * repeatFactor) + accuracyBonus + reviewBonus;
  const totalXp = Math.max(10, Math.round(subtotalXp * multiplier));

  // Skill-Elo-Berechnung (Schach-inspiriert mit Etappen-Cap gegen Farming)
  const targetElo =
    (isSpecial ? 1120 : TIER_TARGET_ELO[clampedTier] || 1050) + (isBoss ? 65 : 0);

  const performance = Math.max(
    0,
    Math.min(1, accuracy / 100 + (reviewedMistakes ? 0.08 : 0))
  );

  // Erwartungswert: je höher das eigene Elo über dem Lektions-Niveau liegt, desto höher die Erwartung
  const expected = 1 / (1 + Math.pow(10, (targetElo - currentElo) / 320));

  let eloDelta = 0;
  let farmingCapped = false;

  if (priorCompletions >= 3) {
    // Ab dem 4. Durchgang derselben Lektion kein Elo-Gewinn mehr (Anti-Farming)
    eloDelta = 0;
    farmingCapped = true;
  } else if (priorCompletions >= 1 && currentElo >= targetElo) {
    // Alte leichte Lektion wiederholt, obwohl Niveau schon drüber liegt
    eloDelta = 0;
    farmingCapped = true;
  } else {
    const kFactor =
      priorCompletions === 0
        ? isBoss
          ? 48
          : 38
        : priorCompletions === 1
          ? 18
          : 8;

    let rawDelta = Math.round(kFactor * (performance - expected * 0.72));

    // Bei sehr starker Leistung auf passendem Niveau mindestens leichter Zuwachs
    if (performance >= 0.8 && currentElo < targetElo && rawDelta < 4) {
      rawDelta = priorCompletions === 0 ? 8 : 3;
    }

    // Maximaler Verlust sanft begrenzen, damit Fehler nicht frustrieren
    rawDelta = Math.max(-12, Math.min(48, rawDelta));

    // Bei Wiederholungen nicht über das Ziel-Elo der Lektion hinaus klettern
    if (priorCompletions > 0 && currentElo + rawDelta > targetElo) {
      rawDelta = Math.max(0, targetElo - currentElo);
      if (rawDelta === 0) farmingCapped = true;
    }

    eloDelta = rawDelta;
  }

  const newElo = Math.max(MIN_ELO, currentElo + eloDelta);

  return {
    baseXp: rawBaseXp,
    repeatFactor,
    streakMultiplier: multiplier,
    streakMultiplierLabel,
    totalXp,
    eloDelta: newElo - currentElo,
    newElo,
    farmingCapped,
    priorCompletions,
  };
}

/**
 * Berechnet XP- und sanfte Elo-Belohnung für Karten-Decks oder Stolperstellen-Training.
 */
export function calculatePracticeReward({
  kind = 'deck', // 'deck' | 'mistakes'
  accuracy = 100,
  cardCount = 8,
  priorTodayCount = 0,
  currentElo = INITIAL_ELO,
  streak = 0,
}) {
  const repeatFactor = priorTodayCount === 0 ? 1 : priorTodayCount === 1 ? 0.5 : 0.2;
  const baseXp = kind === 'mistakes' ? 65 : Math.min(75, Math.max(35, cardCount * 5));
  const { multiplier, label: streakMultiplierLabel } = getStreakMultiplier(streak);
  const totalXp = Math.max(10, Math.round(baseXp * repeatFactor * multiplier));

  // Stolperstellen-Meistern bringt moderates Elo (bis 1350), Decks festigen sanft (+3..+8)
  let eloDelta = 0;
  if (priorTodayCount === 0 && accuracy >= 75) {
    if (kind === 'mistakes' && currentElo < 1500) {
      eloDelta = accuracy >= 90 ? 12 : 7;
    } else if (kind === 'deck' && currentElo < 1250) {
      eloDelta = 5;
    }
  }

  return {
    totalXp,
    eloDelta,
    newElo: Math.max(MIN_ELO, currentElo + eloDelta),
    streakMultiplier: multiplier,
    streakMultiplierLabel,
  };
}

/**
 * Definiert 3 tägliche Mini-Quests für ein Datum.
 */
export function buildDailyQuests(questState = {}) {
  const lessonsDone = questState.lessons || 0;
  const practiceDone = questState.practice || 0;
  const bestCombo = questState.bestCombo || 0;
  const claimed = new Set(questState.claimed || []);

  return [
    {
      id: 'q_lesson',
      title: '1 Lektion abschließen',
      current: Math.min(1, lessonsDone),
      target: 1,
      rewardXp: 35,
      completed: lessonsDone >= 1,
      claimed: claimed.has('q_lesson'),
    },
    {
      id: 'q_combo',
      title: '4 richtige Antworten in Folge',
      current: Math.min(4, bestCombo),
      target: 4,
      rewardXp: 30,
      completed: bestCombo >= 4,
      claimed: claimed.has('q_combo'),
    },
    {
      id: 'q_practice',
      title: '1 Deck oder Stolperstellen üben',
      current: Math.min(1, practiceDone),
      target: 1,
      rewardXp: 30,
      completed: practiceDone >= 1,
      claimed: claimed.has('q_practice'),
    },
  ];
}

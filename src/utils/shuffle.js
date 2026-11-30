/**
 * Fisher-Yates Shuffle & schwierigkeitsgruppiertes Mischen.
 */

export function shuffleArray(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Mischt Übungen innerhalb gleicher Schwierigkeitsstufen,
 * bewahrt aber die logische Progression von leicht nach schwer.
 */
export function smartShuffleByDifficulty(items) {
  const groups = new Map();

  items.forEach((item) => {
    const difficulty = item.difficulty ?? 3;
    if (!groups.has(difficulty)) {
      groups.set(difficulty, []);
    }
    groups.get(difficulty).push(item);
  });

  const sortedLevels = Array.from(groups.keys()).sort((a, b) => a - b);
  return sortedLevels.flatMap((level) => shuffleArray(groups.get(level)));
}

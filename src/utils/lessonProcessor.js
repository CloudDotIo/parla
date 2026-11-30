import { smartShuffleByDifficulty } from './shuffle.js';

/**
 * Bereitet eine Lektion für die aktive Sitzung vor:
 * Theorie-Karten bleiben als feste Anker an ihrer Position,
 * Übungsblöcke dazwischen werden nach Schwierigkeit intelligent gemischt.
 */
export function prepareLessonContent(rawContent = []) {
  const processed = [];
  let practiceBlock = [];

  for (const item of rawContent) {
    if (item.type === 'theory' || item.keepOrder) {
      if (practiceBlock.length > 0) {
        processed.push(...smartShuffleByDifficulty(practiceBlock));
        practiceBlock = [];
      }
      processed.push(item);
    } else {
      practiceBlock.push(item);
    }
  }

  if (practiceBlock.length > 0) {
    processed.push(...smartShuffleByDifficulty(practiceBlock));
  }

  return processed;
}

/**
 * Ermittelt den normalisierten Task-Typ (abwärtskompatibel mit älteren JSON-Formaten).
 */
export function resolveTaskType(task) {
  if (!task) return null;
  if (task._mistakeType) return task._mistakeType;
  if (task.type) return task.type;
  if (task.incoming && task.options) return 'dialogue';
  if (task.blocks && (task.solution || task.solutions)) return 'sentence';
  if (task.front && task.back) return 'flashcard';
  if (task.options && task.answer) return 'choice';
  return 'theory';
}

function normalizeToken(token) {
  return String(token).trim().toLowerCase();
}

/**
 * Prüft eine Wortbaustein-Antwort gegen alle erlaubten Lösungen.
 */
export function checkSentenceAnswer(userTokens, task) {
  if (!task || !Array.isArray(userTokens) || userTokens.length === 0) return false;

  const normalizedUser = userTokens.map(normalizeToken);
  const validSolutions =
    Array.isArray(task.solutions) && task.solutions.length > 0
      ? task.solutions
      : task.solution
        ? [task.solution]
        : [];

  return validSolutions.some((sol) => {
    if (!Array.isArray(sol) || sol.length !== normalizedUser.length) return false;
    return sol.every((token, idx) => normalizeToken(token) === normalizedUser[idx]);
  });
}

/**
 * Liefert alternative richtige Formulierungen (ohne die bereits gewählte Antwort).
 */
export function getAlternativeSolutions(userTokens, task) {
  if (!task || !Array.isArray(task.solutions) || task.solutions.length <= 1) return [];
  const userJoined = userTokens.map(normalizeToken).join(' ');

  return task.solutions
    .filter((sol) => sol.map(normalizeToken).join(' ') !== userJoined)
    .map((sol) => sol.join(' '));
}

/**
 * Entfernt temporäre Sitzungs-Felder vor dem Speichern einer Stolperstelle.
 */
export function sanitizeTaskForStorage(item) {
  if (!item || typeof item !== 'object') return null;
  const copy = { ...item };
  delete copy._shuffledBlocks;
  delete copy._shuffledOptions;
  delete copy._mistakeType;

  // Deck-Karten zu übbaren Flashcards normalisieren
  if (!copy.type && copy.front && copy.back) {
    copy.type = 'flashcard';
  }
  return copy;
}

/**
 * Extrahiert eine stabile ID und eine lesbare Beschriftung für die Fehlerstatistik.
 */
export function getMistakeMeta(item) {
  const id = item.id || item.front || item.targetText || item.audioText || item.prompt || 'item';
  const label =
    item.targetText ||
    item.front ||
    (item.type === 'listening' ? item.audioText || item.context : null) ||
    (item.incoming?.target ? `${item.incoming.target}` : null) ||
    item.prompt ||
    item.answer ||
    id;

  return { id, label };
}

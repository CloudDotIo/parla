/**
 * Namespaced LocalStorage Helfer + Datums-Utilities für echte Streak- & Tagesminuten-Logik.
 */

export function buildStorageKey(languageId, key) {
  return `parla_${languageId}_${key}`;
}

export function readStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota oder Private-Mode still behandeln
  }
}

export function getTodayDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Berechnet den aktuellen Tages-Streak aus einer Map { "YYYY-MM-DD": minuten }.
 */
export function calculateStreak(dailyActivity = {}) {
  const activeDates = Object.keys(dailyActivity).filter((d) => dailyActivity[d] > 0);
  if (activeDates.length === 0) return 0;

  const activeSet = new Set(activeDates);
  const cursor = new Date();
  const todayKey = getTodayDateKey(cursor);

  // Falls heute noch nicht geübt wurde, prüfen ob gestern aktiv war (Streak läuft noch)
  if (!activeSet.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeSet.has(getTodayDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeSet.has(getTodayDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

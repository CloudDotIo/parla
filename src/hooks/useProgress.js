import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage.js';
import { buildStorageKey, calculateStreak, getTodayDateKey } from '../services/storage.js';
import { getMistakeMeta } from '../utils/lessonProcessor.js';

const DEFAULT_PREFERENCES = {
  slowSpeech: false,
  soundEffects: true,
  darkMode: false,
};

/**
 * Verwaltet den gesamten Lernfortschritt sprachspezifisch im LocalStorage:
 * abgeschlossene Lektionen, XP, echte Tagesminuten & Streaks, Fehlerstatistik und Einstellungen.
 */
export function useProgress(languageId) {
  const [completedLessons, setCompletedLessons] = useLocalStorage(
    buildStorageKey(languageId, 'completed_lessons'),
    []
  );
  const [xp, setXp] = useLocalStorage(buildStorageKey(languageId, 'xp'), 0);
  const [dailyActivity, setDailyActivity] = useLocalStorage(
    buildStorageKey(languageId, 'daily_activity'),
    {}
  );
  const [mistakeStats, setMistakeStats] = useLocalStorage(
    buildStorageKey(languageId, 'mistake_stats'),
    {}
  );
  const [preferences, setPreferences] = useLocalStorage(
    buildStorageKey(languageId, 'preferences'),
    DEFAULT_PREFERENCES
  );

  const todayKey = getTodayDateKey();
  const todayMinutes = dailyActivity[todayKey] || 0;
  const streak = useMemo(() => calculateStreak(dailyActivity), [dailyActivity]);

  const recordActivity = useCallback(
    (minutesEarned, xpEarned) => {
      const dateKey = getTodayDateKey();
      if (xpEarned > 0) {
        setXp((prev) => prev + xpEarned);
      }
      if (minutesEarned > 0) {
        setDailyActivity((prev) => ({
          ...prev,
          [dateKey]: (prev[dateKey] || 0) + minutesEarned,
        }));
      }
    },
    [setXp, setDailyActivity]
  );

  const completeLessonProgress = useCallback(
    (uniqueLessonId, { durationMinutes = 10, bonusXp = 0 } = {}) => {
      const isFirstTime = !completedLessons.includes(uniqueLessonId);
      const earnedXp = (isFirstTime ? 120 : 40) + bonusXp;

      if (isFirstTime) {
        setCompletedLessons((prev) =>
          prev.includes(uniqueLessonId) ? prev : [...prev, uniqueLessonId]
        );
      }

      recordActivity(durationMinutes, earnedXp);
      return { earnedXp, isFirstTime };
    },
    [completedLessons, setCompletedLessons, recordActivity]
  );

  const completeDeckProgress = useCallback(
    (cardCount = 8) => {
      const minutes = Math.max(3, Math.round(cardCount * 0.6));
      const earnedXp = 60;
      recordActivity(minutes, earnedXp);
      return { earnedXp, minutes };
    },
    [recordActivity]
  );

  const recordMistakeStat = useCallback(
    (item) => {
      const { id, label } = getMistakeMeta(item);
      setMistakeStats((prev) => {
        const existing = prev[id];
        const prevCount = typeof existing === 'number' ? existing : existing?.count || 0;
        return {
          ...prev,
          [id]: { count: prevCount + 1, label },
        };
      });
    },
    [setMistakeStats]
  );

  const togglePreference = useCallback(
    (key) => {
      setPreferences((prev) => ({
        ...prev,
        [key]: !prev[key],
      }));
    },
    [setPreferences]
  );

  const resetProgress = useCallback(() => {
    setCompletedLessons([]);
    setXp(0);
    setDailyActivity({});
    setMistakeStats({});
  }, [setCompletedLessons, setXp, setDailyActivity, setMistakeStats]);

  const topMistakes = useMemo(() => {
    return Object.entries(mistakeStats)
      .map(([id, entry]) => ({
        id,
        count: typeof entry === 'number' ? entry : entry.count,
        label: typeof entry === 'number' ? id : entry.label || id,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [mistakeStats]);

  return {
    completedLessons,
    xp,
    streak,
    todayMinutes,
    preferences,
    topMistakes,
    completeLessonProgress,
    completeDeckProgress,
    recordMistakeStat,
    togglePreference,
    resetProgress,
  };
}

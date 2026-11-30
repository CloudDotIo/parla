import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage.js';
import { buildStorageKey, calculateStreak, getTodayDateKey } from '../services/storage.js';
import { getMistakeMeta, sanitizeTaskForStorage } from '../utils/lessonProcessor.js';
import {
  INITIAL_ELO,
  DEFAULT_RANKS,
  calculateLevel,
  getRankInfo,
  getStreakMultiplier,
  calculateLessonReward,
  calculatePracticeReward,
  buildDailyQuests,
} from '../utils/gamification.js';

const DEFAULT_PREFERENCES = {
  slowSpeech: false,
  soundEffects: true,
  darkMode: false,
};

function getFreshQuestState(todayKey) {
  return {
    date: todayKey,
    lessons: 0,
    practice: 0,
    bestCombo: 0,
    claimed: [],
  };
}

/**
 * Verwaltet den gesamten Lernfortschritt sprachspezifisch im LocalStorage:
 * Lektionen + Abschlusszähler (Anti-Farming), XP, Skill-Elo, Level & Ränge,
 * Tagesminuten & Streak-Multiplier, Tages-Quests, Deck-SRS-Status, trainierbare Stolperstellen
 * sowie Export/Import per Transfer-Code.
 */
export function useProgress(languageId, ranks = DEFAULT_RANKS) {
  const [completedLessons, setCompletedLessons] = useLocalStorage(
    buildStorageKey(languageId, 'completed_lessons'),
    []
  );
  const [lessonCompletions, setLessonCompletions] = useLocalStorage(
    buildStorageKey(languageId, 'lesson_completions'),
    {}
  );
  const [xp, setXp] = useLocalStorage(buildStorageKey(languageId, 'xp'), 0);
  const [elo, setElo] = useLocalStorage(buildStorageKey(languageId, 'elo'), INITIAL_ELO);
  const [dailyActivity, setDailyActivity] = useLocalStorage(
    buildStorageKey(languageId, 'daily_activity'),
    {}
  );
  const [mistakeStats, setMistakeStats] = useLocalStorage(
    buildStorageKey(languageId, 'mistake_stats'),
    {}
  );
  const [deckProgress, setDeckProgress] = useLocalStorage(
    buildStorageKey(languageId, 'deck_progress'),
    {}
  );
  const [dailyQuestRaw, setDailyQuestRaw] = useLocalStorage(
    buildStorageKey(languageId, 'daily_quests'),
    getFreshQuestState(getTodayDateKey())
  );
  const [preferences, setPreferences] = useLocalStorage(
    buildStorageKey(languageId, 'preferences'),
    DEFAULT_PREFERENCES
  );

  const todayKey = getTodayDateKey();
  const todayMinutes = dailyActivity[todayKey] || 0;
  const streak = useMemo(() => calculateStreak(dailyActivity), [dailyActivity]);
  const streakBonus = useMemo(() => getStreakMultiplier(streak), [streak]);
  const levelInfo = useMemo(() => calculateLevel(xp), [xp]);
  const rankInfo = useMemo(() => getRankInfo(elo, ranks), [elo, ranks]);

  const currentQuestState = useMemo(() => {
    if (dailyQuestRaw?.date === todayKey) return dailyQuestRaw;
    return getFreshQuestState(todayKey);
  }, [dailyQuestRaw, todayKey]);

  const dailyQuests = useMemo(
    () => buildDailyQuests(currentQuestState),
    [currentQuestState]
  );

  /**
   * Aktualisiert Tages-Quests und vergibt automatisch Bonus-XP für neu abgeschlossene Quests.
   */
  const applyQuestProgress = useCallback(
    ({ addLessons = 0, addPractice = 0, combo = 0 }) => {
      const dateKey = getTodayDateKey();
      const base =
        dailyQuestRaw?.date === dateKey ? dailyQuestRaw : getFreshQuestState(dateKey);

      const nextState = {
        date: dateKey,
        lessons: (base.lessons || 0) + addLessons,
        practice: (base.practice || 0) + addPractice,
        bestCombo: Math.max(base.bestCombo || 0, combo || 0),
        claimed: [...(base.claimed || [])],
      };

      const evaluated = buildDailyQuests(nextState);
      let questBonusXp = 0;
      const newlyCompletedQuests = [];

      evaluated.forEach((q) => {
        if (q.completed && !q.claimed) {
          nextState.claimed.push(q.id);
          questBonusXp += q.rewardXp;
          newlyCompletedQuests.push(q.title);
        }
      });

      setDailyQuestRaw(nextState);
      return { questBonusXp, newlyCompletedQuests };
    },
    [dailyQuestRaw, setDailyQuestRaw]
  );

  const recordActivityMinutes = useCallback(
    (minutesEarned) => {
      if (minutesEarned <= 0) return;
      const dateKey = getTodayDateKey();
      setDailyActivity((prev) => ({
        ...prev,
        [dateKey]: (prev[dateKey] || 0) + minutesEarned,
      }));
    },
    [setDailyActivity]
  );

  const getCompletionCount = useCallback(
    (uniqueLessonId) => {
      if (typeof lessonCompletions[uniqueLessonId] === 'number') {
        return lessonCompletions[uniqueLessonId];
      }
      return completedLessons.includes(uniqueLessonId) ? 1 : 0;
    },
    [lessonCompletions, completedLessons]
  );

  const completeLessonProgress = useCallback(
    (
      uniqueLessonId,
      {
        tier = 1,
        isBoss = false,
        isSpecial = false,
        durationMinutes = 10,
        accuracy = 100,
        reviewedMistakes = false,
        maxCombo = 0,
      } = {}
    ) => {
      const priorCompletions = getCompletionCount(uniqueLessonId);
      const effectiveStreak = todayMinutes > 0 ? streak : Math.max(1, streak);

      const reward = calculateLessonReward({
        tier,
        isBoss,
        isSpecial,
        priorCompletions,
        accuracy,
        reviewedMistakes,
        currentElo: elo,
        streak: effectiveStreak,
      });

      const { questBonusXp, newlyCompletedQuests } = applyQuestProgress({
        addLessons: 1,
        combo: maxCombo,
      });

      const totalEarnedXp = reward.totalXp + questBonusXp;
      const prevLevel = calculateLevel(xp).level;
      const newLevel = calculateLevel(xp + totalEarnedXp).level;
      const prevRank = getRankInfo(elo, ranks).current;
      const newRank = getRankInfo(reward.newElo, ranks).current;

      setCompletedLessons((prev) =>
        prev.includes(uniqueLessonId) ? prev : [...prev, uniqueLessonId]
      );
      setLessonCompletions((prev) => ({
        ...prev,
        [uniqueLessonId]: priorCompletions + 1,
      }));
      setXp((prev) => prev + totalEarnedXp);
      setElo(reward.newElo);
      recordActivityMinutes(durationMinutes);

      return {
        earnedXp: reward.totalXp,
        questBonusXp,
        totalEarnedXp,
        newlyCompletedQuests,
        eloDelta: reward.eloDelta,
        newElo: reward.newElo,
        prevLevel,
        newLevel,
        leveledUp: newLevel > prevLevel,
        prevRank,
        newRank,
        rankedUp: newRank.id !== prevRank.id && reward.eloDelta > 0,
        streakMultiplier: reward.streakMultiplier,
        streakMultiplierLabel: reward.streakMultiplierLabel,
        repeatFactor: reward.repeatFactor,
        farmingCapped: reward.farmingCapped,
        priorCompletions,
        isFirstTime: priorCompletions === 0,
      };
    },
    [
      getCompletionCount,
      todayMinutes,
      streak,
      elo,
      xp,
      ranks,
      applyQuestProgress,
      setCompletedLessons,
      setLessonCompletions,
      setXp,
      setElo,
      recordActivityMinutes,
    ]
  );

  const completeMistakePracticeProgress = useCallback(
    ({ accuracy = 100, taskCount = 5, maxCombo = 0 } = {}) => {
      const priorToday = currentQuestState.practice || 0;
      const effectiveStreak = todayMinutes > 0 ? streak : Math.max(1, streak);
      const minutes = Math.max(3, Math.round(taskCount * 0.9));

      const reward = calculatePracticeReward({
        kind: 'mistakes',
        accuracy,
        cardCount: taskCount,
        priorTodayCount: priorToday,
        currentElo: elo,
        streak: effectiveStreak,
      });

      const { questBonusXp, newlyCompletedQuests } = applyQuestProgress({
        addPractice: 1,
        combo: maxCombo,
      });

      const totalEarnedXp = reward.totalXp + questBonusXp;
      const prevLevel = calculateLevel(xp).level;
      const newLevel = calculateLevel(xp + totalEarnedXp).level;
      const prevRank = getRankInfo(elo, ranks).current;
      const newRank = getRankInfo(reward.newElo, ranks).current;

      setXp((prev) => prev + totalEarnedXp);
      setElo(reward.newElo);
      recordActivityMinutes(minutes);

      return {
        earnedXp: reward.totalXp,
        questBonusXp,
        totalEarnedXp,
        newlyCompletedQuests,
        eloDelta: reward.eloDelta,
        newElo: reward.newElo,
        prevLevel,
        newLevel,
        leveledUp: newLevel > prevLevel,
        prevRank,
        newRank,
        rankedUp: newRank.id !== prevRank.id && reward.eloDelta > 0,
        streakMultiplier: reward.streakMultiplier,
        streakMultiplierLabel: reward.streakMultiplierLabel,
        durationMinutes: minutes,
      };
    },
    [
      currentQuestState.practice,
      todayMinutes,
      streak,
      elo,
      xp,
      ranks,
      applyQuestProgress,
      setXp,
      setElo,
      recordActivityMinutes,
    ]
  );

  const completeDeckProgress = useCallback(
    (cardCount = 8, accuracy = 100) => {
      const priorToday = currentQuestState.practice || 0;
      const effectiveStreak = todayMinutes > 0 ? streak : Math.max(1, streak);
      const minutes = Math.max(3, Math.round(cardCount * 0.6));

      const reward = calculatePracticeReward({
        kind: 'deck',
        accuracy,
        cardCount,
        priorTodayCount: priorToday,
        currentElo: elo,
        streak: effectiveStreak,
      });

      const { questBonusXp, newlyCompletedQuests } = applyQuestProgress({
        addPractice: 1,
      });

      const totalEarnedXp = reward.totalXp + questBonusXp;
      setXp((prev) => prev + totalEarnedXp);
      setElo(reward.newElo);
      recordActivityMinutes(minutes);

      return {
        earnedXp: reward.totalXp,
        questBonusXp,
        totalEarnedXp,
        newlyCompletedQuests,
        eloDelta: reward.eloDelta,
        newElo: reward.newElo,
        minutes,
        streakMultiplierLabel: reward.streakMultiplierLabel,
      };
    },
    [
      currentQuestState.practice,
      todayMinutes,
      streak,
      elo,
      applyQuestProgress,
      setXp,
      setElo,
      recordActivityMinutes,
    ]
  );

  const rateDeckCard = useCallback(
    (cardId, rating) => {
      if (!cardId) return;
      const dateKey = getTodayDateKey();
      setDeckProgress((prev) => {
        const current = prev[cardId]?.level || 0;
        let nextLevel = current;
        if (rating === 'again') nextLevel = 0;
        else if (rating === 'good') nextLevel = Math.min(3, current + 1);
        else if (rating === 'easy') nextLevel = Math.min(3, current + 2);

        return {
          ...prev,
          [cardId]: { level: nextLevel, lastReviewed: dateKey },
        };
      });
    },
    [setDeckProgress]
  );

  const recordMistakeStat = useCallback(
    (item) => {
      const { id, label } = getMistakeMeta(item);
      const taskSnapshot = sanitizeTaskForStorage(item);

      setMistakeStats((prev) => {
        const existing = prev[id];
        const prevCount = typeof existing === 'number' ? existing : existing?.count || 0;
        return {
          ...prev,
          [id]: {
            count: prevCount + 1,
            label,
            task: taskSnapshot || (typeof existing === 'object' ? existing.task : null),
          },
        };
      });
    },
    [setMistakeStats]
  );

  const resolveMistake = useCallback(
    (item) => {
      const { id } = getMistakeMeta(item);
      setMistakeStats((prev) => {
        const existing = prev[id];
        if (!existing) return prev;
        const count = typeof existing === 'number' ? existing : existing.count || 0;
        const next = { ...prev };
        if (count <= 1) {
          delete next[id];
        } else {
          next[id] =
            typeof existing === 'object'
              ? { ...existing, count: count - 1 }
              : { count: count - 1, label: id };
        }
        return next;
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
    setLessonCompletions({});
    setXp(0);
    setElo(INITIAL_ELO);
    setDailyActivity({});
    setMistakeStats({});
    setDeckProgress({});
    setDailyQuestRaw(getFreshQuestState(getTodayDateKey()));
  }, [
    setCompletedLessons,
    setLessonCompletions,
    setXp,
    setElo,
    setDailyActivity,
    setMistakeStats,
    setDeckProgress,
    setDailyQuestRaw,
  ]);

  const getExportSnapshot = useCallback(
    () => ({
      languageId,
      xp,
      elo,
      lessonCompletions:
        Object.keys(lessonCompletions).length > 0
          ? lessonCompletions
          : Object.fromEntries(completedLessons.map((id) => [id, 1])),
      dailyActivity,
      deckProgress,
      mistakeStats,
      preferences,
    }),
    [
      languageId,
      xp,
      elo,
      lessonCompletions,
      completedLessons,
      dailyActivity,
      deckProgress,
      mistakeStats,
      preferences,
    ]
  );

  const importProgressSnapshot = useCallback(
    (snapshot) => {
      setXp(snapshot.xp || 0);
      setElo(snapshot.elo || INITIAL_ELO);
      setLessonCompletions(snapshot.lessonCompletions || {});
      setCompletedLessons(snapshot.completedLessons || []);
      setDailyActivity(snapshot.dailyActivity || {});
      setDeckProgress(snapshot.deckProgress || {});
      setMistakeStats(snapshot.mistakeStats || {});
      if (snapshot.preferences && Object.keys(snapshot.preferences).length > 0) {
        setPreferences((prev) => ({ ...prev, ...snapshot.preferences }));
      }
    },
    [
      setXp,
      setElo,
      setLessonCompletions,
      setCompletedLessons,
      setDailyActivity,
      setDeckProgress,
      setMistakeStats,
      setPreferences,
    ]
  );

  const topMistakes = useMemo(() => {
    return Object.entries(mistakeStats)
      .map(([id, entry]) => ({
        id,
        count: typeof entry === 'number' ? entry : entry.count,
        label: typeof entry === 'number' ? id : entry.label || id,
        task: typeof entry === 'object' ? entry.task || null : null,
      }))
      .filter((m) => m.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [mistakeStats]);

  const practiceableMistakes = useMemo(() => {
    return Object.entries(mistakeStats)
      .map(([, entry]) => (typeof entry === 'object' && entry.count > 0 ? entry.task : null))
      .filter(Boolean);
  }, [mistakeStats]);

  return {
    completedLessons,
    lessonCompletions,
    xp,
    elo,
    levelInfo,
    rankInfo,
    streak,
    streakBonus,
    todayMinutes,
    dailyQuests,
    deckProgress,
    preferences,
    topMistakes,
    practiceableMistakes,
    getCompletionCount,
    completeLessonProgress,
    completeMistakePracticeProgress,
    completeDeckProgress,
    rateDeckCard,
    recordMistakeStat,
    resolveMistake,
    togglePreference,
    resetProgress,
    getExportSnapshot,
    importProgressSnapshot,
  };
}

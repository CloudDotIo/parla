import { useState, useCallback, useMemo } from 'react';
import { shuffleArray } from '../utils/shuffle.js';
import {
  prepareLessonContent,
  resolveTaskType,
  checkSentenceAnswer,
  getAlternativeSolutions,
} from '../utils/lessonProcessor.js';
import { playSoundEffect } from '../services/soundEffects.js';

/**
 * Bereitet Optionen & Wortbausteine deterministisch beim Start der Sitzung vor,
 * damit sich beim Rendern nichts zufällig neu mischt.
 */
function hydrateTaskOptions(task, defaultChoicePool = []) {
  const type = resolveTaskType(task);

  if (type === 'sentence' && Array.isArray(task.blocks)) {
    return { ...task, _shuffledBlocks: shuffleArray(task.blocks) };
  }

  if (type === 'choice' || type === 'listening') {
    if (Array.isArray(task.options) && task.options.length > 0) {
      return { ...task, _shuffledOptions: shuffleArray(task.options) };
    }
    const distractors = shuffleArray(
      defaultChoicePool.filter((item) => item !== task.answer)
    ).slice(0, 3);
    return { ...task, _shuffledOptions: shuffleArray([...distractors, task.answer]) };
  }

  if (type === 'dialogue' && Array.isArray(task.options)) {
    return { ...task, _shuffledOptions: shuffleArray(task.options) };
  }

  return task;
}

/**
 * Kapselt die komplette State-Machine für reguläre Lektionen UND Stolperstellen-Training:
 * Theorie, Auswahl, Hörverständnis, Dialog, Satzbau, Karteikarten, Kombo-Tracking,
 * Fehler-Wiederholung und detaillierte XP/Elo/Level-Up-Abschlussübersicht.
 */
export function useLessonSession({
  defaultChoicePool,
  soundEnabled,
  speak,
  onRecordMistake,
  onResolveMistake,
  onCompleteLesson,
  onCompleteMistakePractice,
}) {
  const [lesson, setLesson] = useState(null);
  const [sessionMode, setSessionMode] = useState('lesson'); // 'lesson' | 'mistakes'
  const [phase, setPhase] = useState('idle'); // 'idle' | 'active' | 'review_intro' | 'review' | 'complete'
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);

  // Interaktions-State pro Aufgabe
  const [selectedBlockIndices, setSelectedBlockIndices] = useState([]);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false);

  // Sitzungs-Statistiken & Fehler
  const [sessionMistakes, setSessionMistakes] = useState([]);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [milestoneToast, setMilestoneToast] = useState(null);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [completionSummary, setCompletionSummary] = useState(null);

  const resetTaskInteraction = useCallback(() => {
    setSelectedBlockIndices([]);
    setSelectedChoice(null);
    setFeedback(null);
    setIsFlipped(false);
  }, []);

  const toggleFlip = useCallback(() => {
    setIsFlipped((prev) => {
      playSoundEffect('flip', soundEnabled);
      return !prev;
    });
  }, [soundEnabled]);

  const startSession = useCallback(
    (moduleMeta, lessonMeta, lessonData) => {
      const prepared = prepareLessonContent(lessonData.content || []).map((task) =>
        hydrateTaskOptions(task, defaultChoicePool)
      );

      setSessionMode('lesson');
      setLesson({
        ...lessonMeta,
        ...lessonData,
        moduleId: moduleMeta.id,
        tier: moduleMeta.tier || 1,
        isSpecial: moduleMeta.variant === 'special',
        isBoss: lessonMeta.type === 'boss',
        uniqueId: `${moduleMeta.id}_${lessonMeta.id}`,
      });
      setQueue(prepared);
      setIndex(0);
      setPhase('active');
      setSessionMistakes([]);
      setCombo(0);
      setMaxCombo(0);
      setMilestoneToast(null);
      setAttemptsCount(0);
      setCorrectCount(0);
      setCompletionSummary(null);
      resetTaskInteraction();
    },
    [defaultChoicePool, resetTaskInteraction]
  );

  const startMistakePractice = useCallback(
    (mistakeTasks) => {
      if (!Array.isArray(mistakeTasks) || mistakeTasks.length === 0) return;
      const prepared = shuffleArray(mistakeTasks)
        .slice(0, 10)
        .map((task) => hydrateTaskOptions(task, defaultChoicePool));

      setSessionMode('mistakes');
      setLesson({
        id: 'mistakes_practice',
        title: 'Stolperstellen-Training',
        durationMinutes: Math.max(3, Math.round(prepared.length * 0.9)),
      });
      setQueue(prepared);
      setIndex(0);
      setPhase('active');
      setSessionMistakes([]);
      setCombo(0);
      setMaxCombo(0);
      setMilestoneToast(null);
      setAttemptsCount(0);
      setCorrectCount(0);
      setCompletionSummary(null);
      resetTaskInteraction();
    },
    [defaultChoicePool, resetTaskInteraction]
  );

  const exitSession = useCallback(() => {
    setLesson(null);
    setPhase('idle');
    setQueue([]);
    setIndex(0);
    setSessionMistakes([]);
    setMilestoneToast(null);
    setCompletionSummary(null);
    resetTaskInteraction();
  }, [resetTaskInteraction]);

  const currentTask = useMemo(() => {
    if (phase !== 'active' && phase !== 'review') return null;
    return queue[index] || null;
  }, [phase, queue, index]);

  const selectedBlocks = useMemo(() => {
    if (!currentTask?._shuffledBlocks) return [];
    return selectedBlockIndices.map((i) => currentTask._shuffledBlocks[i]);
  }, [currentTask, selectedBlockIndices]);

  const bumpCombo = useCallback(() => {
    const nextCombo = combo + 1;
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    if (nextCombo === 4 && maxCombo < 4) {
      setMilestoneToast({ id: Date.now(), text: '4er-Serie · Tages-Quest erreicht!' });
    }
    return nextCombo;
  }, [combo, maxCombo]);

  const finishLesson = useCallback(
    (reviewedMistakes = false) => {
      if (!lesson) return;
      const accuracy =
        attemptsCount > 0 ? Math.round((correctCount / attemptsCount) * 100) : 100;

      const reward =
        sessionMode === 'mistakes'
          ? onCompleteMistakePractice({
              accuracy,
              taskCount: queue.length,
              maxCombo,
            })
          : onCompleteLesson(lesson.uniqueId, {
              tier: lesson.tier,
              isBoss: lesson.isBoss,
              isSpecial: lesson.isSpecial,
              durationMinutes: lesson.durationMinutes || 10,
              accuracy,
              reviewedMistakes,
              maxCombo,
            });

      playSoundEffect(
        reward.rankedUp || reward.leveledUp ? 'levelUp' : 'complete',
        soundEnabled
      );
      setCompletionSummary({
        title: lesson.title,
        isMistakePractice: sessionMode === 'mistakes',
        accuracy,
        durationMinutes: reward.durationMinutes || lesson.durationMinutes || 10,
        ...reward,
      });
      setPhase('complete');
    },
    [
      lesson,
      attemptsCount,
      correctCount,
      sessionMode,
      queue.length,
      maxCombo,
      onCompleteMistakePractice,
      onCompleteLesson,
      soundEnabled,
    ]
  );

  const registerMistake = useCallback(
    (task) => {
      onRecordMistake(task);
      setSessionMistakes((prev) => {
        if (prev.some((m) => m.id === task.id)) return prev;
        return [...prev, task];
      });
    },
    [onRecordMistake]
  );

  const advance = useCallback(() => {
    if (index < queue.length - 1) {
      setIndex((prev) => prev + 1);
      resetTaskInteraction();
      return;
    }

    if (phase === 'active' && sessionMode === 'lesson' && sessionMistakes.length > 0) {
      setPhase('review_intro');
      resetTaskInteraction();
      return;
    }

    finishLesson(phase === 'review');
  }, [index, queue.length, phase, sessionMode, sessionMistakes.length, resetTaskInteraction, finishLesson]);

  const startReviewPhase = useCallback(() => {
    const reviewTasks = shuffleArray(sessionMistakes)
      .slice(0, 10)
      .map((task) => hydrateTaskOptions(task, defaultChoicePool));
    setQueue(reviewTasks);
    setIndex(0);
    setPhase('review');
    resetTaskInteraction();
  }, [sessionMistakes, defaultChoicePool, resetTaskInteraction]);

  const skipReviewPhase = useCallback(() => {
    finishLesson(false);
  }, [finishLesson]);

  // --- Task-spezifische Handler ---

  const submitChoice = useCallback(
    (chosenValue) => {
      if (!currentTask || feedback) return;
      const isCorrect = chosenValue === currentTask.answer;
      const taskType = resolveTaskType(currentTask);

      const matchedOptionObj =
        taskType === 'dialogue' && Array.isArray(currentTask.options)
          ? currentTask.options.find(
              (o) => typeof o === 'object' && o.text === currentTask.answer
            )
          : null;

      // Audio nur abspielen/anbieten, wenn die Antwort selbst in der Zielsprache steht
      const answerIsTargetLang =
        taskType === 'listening'
          ? false
          : taskType === 'dialogue'
            ? Boolean(matchedOptionObj?.translation)
            : !currentTask.targetText;

      const audioOnCorrect = answerIsTargetLang
        ? currentTask.answer
        : taskType === 'listening'
          ? null
          : currentTask.audioText || null;

      setSelectedChoice(chosenValue);
      setAttemptsCount((c) => c + 1);

      if (isCorrect) {
        setCorrectCount((c) => c + 1);
        const nextCombo = bumpCombo();
        playSoundEffect('correct', soundEnabled, { combo: nextCombo });
        if (audioOnCorrect) speak(audioOnCorrect);
        if (sessionMode === 'mistakes' && onResolveMistake) {
          onResolveMistake(currentTask);
        }
        setFeedback({
          status: 'correct',
          explanation: currentTask.explanation || null,
        });
      } else {
        setCombo(0);
        playSoundEffect('incorrect', soundEnabled);
        if (phase === 'active') registerMistake(currentTask);
        setFeedback({
          status: 'incorrect',
          solution: currentTask.answer,
          solutionAudio: answerIsTargetLang ? currentTask.answer : null,
          explanation: currentTask.explanation || null,
        });
      }
    },
    [
      currentTask,
      feedback,
      bumpCombo,
      soundEnabled,
      speak,
      sessionMode,
      onResolveMistake,
      phase,
      registerMistake,
    ]
  );

  const toggleBlockIndex = useCallback(
    (bankIndex) => {
      if (feedback || !currentTask?._shuffledBlocks) return;
      if (selectedBlockIndices.includes(bankIndex)) return;
      playSoundEffect('tap', soundEnabled);
      setSelectedBlockIndices((prev) => [...prev, bankIndex]);
      speak(currentTask._shuffledBlocks[bankIndex]);
    },
    [feedback, currentTask, selectedBlockIndices, soundEnabled, speak]
  );

  const removeSelectedBlockAt = useCallback(
    (answerPosition) => {
      if (feedback) return;
      playSoundEffect('tap', soundEnabled);
      setSelectedBlockIndices((prev) => prev.filter((_, i) => i !== answerPosition));
    },
    [feedback, soundEnabled]
  );

  const checkSentence = useCallback(() => {
    if (!currentTask || feedback || selectedBlocks.length === 0) return;

    const isCorrect = checkSentenceAnswer(selectedBlocks, currentTask);
    const solutionText = currentTask.targetText || (currentTask.solution || []).join(' ');
    setAttemptsCount((c) => c + 1);

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      const nextCombo = bumpCombo();
      playSoundEffect('correct', soundEnabled, { combo: nextCombo });
      speak(currentTask.audioText || solutionText);
      if (sessionMode === 'mistakes' && onResolveMistake) {
        onResolveMistake(currentTask);
      }
      setFeedback({
        status: 'correct',
        alternatives: getAlternativeSolutions(selectedBlocks, currentTask),
        explanation: currentTask.tip || null,
      });
    } else {
      setCombo(0);
      playSoundEffect('incorrect', soundEnabled);
      if (phase === 'active') registerMistake(currentTask);
      setFeedback({
        status: 'incorrect',
        solution: solutionText,
        solutionAudio: currentTask.audioText || solutionText,
        explanation: currentTask.tip || null,
      });
    }
  }, [
    currentTask,
    feedback,
    selectedBlocks,
    bumpCombo,
    soundEnabled,
    speak,
    sessionMode,
    onResolveMistake,
    phase,
    registerMistake,
  ]);

  const answerFlashcard = useCallback(
    (knewIt) => {
      if (!currentTask) return;
      setAttemptsCount((c) => c + 1);

      if (knewIt) {
        setCorrectCount((c) => c + 1);
        const nextCombo = bumpCombo();
        playSoundEffect('correct', soundEnabled, { combo: nextCombo });
        if (sessionMode === 'mistakes' && onResolveMistake) {
          onResolveMistake(currentTask);
        }
        advance();
      } else {
        setCombo(0);
        playSoundEffect('incorrect', soundEnabled);
        if (phase === 'active' && sessionMode === 'lesson') {
          registerMistake(currentTask);
          advance();
        } else {
          setQueue((prev) => [...prev, currentTask]);
          setIndex((prev) => prev + 1);
          resetTaskInteraction();
        }
      }
    },
    [
      currentTask,
      bumpCombo,
      soundEnabled,
      sessionMode,
      onResolveMistake,
      advance,
      phase,
      registerMistake,
      resetTaskInteraction,
    ]
  );

  const progressPercent =
    queue.length > 0 ? Math.round((index / queue.length) * 100) : 0;

  return {
    lesson,
    sessionMode,
    phase,
    queue,
    index,
    currentTask,
    progressPercent,
    selectedBlockIndices,
    selectedBlocks,
    selectedChoice,
    feedback,
    isFlipped,
    toggleFlip,
    combo,
    milestoneToast,
    sessionMistakes,
    completionSummary,
    startSession,
    startMistakePractice,
    exitSession,
    advance,
    startReviewPhase,
    skipReviewPhase,
    submitChoice,
    toggleBlockIndex,
    removeSelectedBlockAt,
    checkSentence,
    answerFlashcard,
  };
}

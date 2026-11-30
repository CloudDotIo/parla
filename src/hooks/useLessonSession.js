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

  if (type === 'choice') {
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
 * Kapselt die komplette State-Machine einer aktiven Lektion:
 * Aufgabenfortschritt, Wortbaustein-Indizes, Auswahl/Dialog, Karteikarten-Requeue,
 * Kombo-Zähler, Fehler-Wiederholungsrunde und Abschluss-Zusammenfassung.
 */
export function useLessonSession({
  defaultChoicePool,
  soundEnabled,
  speak,
  onRecordMistake,
  onCompleteLesson,
}) {
  const [lesson, setLesson] = useState(null);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'active' | 'review_intro' | 'review' | 'complete'
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);

  // Interaktions-State pro Aufgabe
  const [selectedBlockIndices, setSelectedBlockIndices] = useState([]);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [feedback, setFeedback] = useState(null); // null | { status: 'correct' | 'incorrect', solution?, alternatives?, explanation? }
  const [isFlipped, setIsFlipped] = useState(false);

  // Sitzungs-Statistiken & Fehler
  const [sessionMistakes, setSessionMistakes] = useState([]);
  const [combo, setCombo] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [completionSummary, setCompletionSummary] = useState(null);

  const resetTaskInteraction = useCallback(() => {
    setSelectedBlockIndices([]);
    setSelectedChoice(null);
    setFeedback(null);
    setIsFlipped(false);
  }, []);

  const startSession = useCallback(
    (moduleMeta, lessonMeta, lessonData) => {
      const prepared = prepareLessonContent(lessonData.content || []).map((task) =>
        hydrateTaskOptions(task, defaultChoicePool)
      );

      setLesson({
        ...lessonMeta,
        ...lessonData,
        moduleId: moduleMeta.id,
        uniqueId: `${moduleMeta.id}_${lessonMeta.id}`,
      });
      setQueue(prepared);
      setIndex(0);
      setPhase('active');
      setSessionMistakes([]);
      setCombo(0);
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

  const finishLesson = useCallback(
    (reviewedMistakes = false) => {
      if (!lesson) return;
      const accuracy =
        attemptsCount > 0 ? Math.round((correctCount / attemptsCount) * 100) : 100;
      const bonusXp = (reviewedMistakes ? 30 : 0) + (accuracy === 100 ? 20 : 0);
      const { earnedXp, isFirstTime } = onCompleteLesson(lesson.uniqueId, {
        durationMinutes: lesson.durationMinutes || 10,
        bonusXp,
      });

      playSoundEffect('complete', soundEnabled);
      setCompletionSummary({
        title: lesson.title,
        earnedXp,
        accuracy,
        durationMinutes: lesson.durationMinutes || 10,
        vocabCount: lesson.vocabulary?.length || 0,
        isFirstTime,
      });
      setPhase('complete');
    },
    [lesson, attemptsCount, correctCount, onCompleteLesson, soundEnabled]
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

    if (phase === 'active' && sessionMistakes.length > 0) {
      setPhase('review_intro');
      resetTaskInteraction();
      return;
    }

    finishLesson(phase === 'review');
  }, [index, queue.length, phase, sessionMistakes.length, resetTaskInteraction, finishLesson]);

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

      // Audio nur abspielen/anbieten, wenn die Antwort in der Zielsprache steht
      const answerIsTargetLang =
        taskType === 'dialogue'
          ? Boolean(matchedOptionObj?.translation)
          : !currentTask.targetText;
      const solutionAudio = answerIsTargetLang
        ? currentTask.answer
        : currentTask.audioText || null;

      setSelectedChoice(chosenValue);
      setAttemptsCount((c) => c + 1);

      if (isCorrect) {
        setCorrectCount((c) => c + 1);
        setCombo((c) => c + 1);
        playSoundEffect('correct', soundEnabled);
        if (solutionAudio) speak(solutionAudio);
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
    [currentTask, feedback, soundEnabled, speak, phase, registerMistake]
  );

  const toggleBlockIndex = useCallback(
    (bankIndex) => {
      if (feedback || !currentTask?._shuffledBlocks) return;
      if (selectedBlockIndices.includes(bankIndex)) return;
      setSelectedBlockIndices((prev) => [...prev, bankIndex]);
      speak(currentTask._shuffledBlocks[bankIndex]);
    },
    [feedback, currentTask, selectedBlockIndices, speak]
  );

  const removeSelectedBlockAt = useCallback(
    (answerPosition) => {
      if (feedback) return;
      setSelectedBlockIndices((prev) => prev.filter((_, i) => i !== answerPosition));
    },
    [feedback]
  );

  const checkSentence = useCallback(() => {
    if (!currentTask || feedback || selectedBlocks.length === 0) return;

    const isCorrect = checkSentenceAnswer(selectedBlocks, currentTask);
    const solutionText = currentTask.targetText || (currentTask.solution || []).join(' ');
    setAttemptsCount((c) => c + 1);

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setCombo((c) => c + 1);
      playSoundEffect('correct', soundEnabled);
      speak(currentTask.audioText || solutionText);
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
  }, [currentTask, feedback, selectedBlocks, soundEnabled, speak, phase, registerMistake]);

  const answerFlashcard = useCallback(
    (knewIt) => {
      if (!currentTask) return;
      setAttemptsCount((c) => c + 1);

      if (knewIt) {
        setCorrectCount((c) => c + 1);
        setCombo((c) => c + 1);
        playSoundEffect('correct', soundEnabled);
        advance();
      } else {
        setCombo(0);
        playSoundEffect('incorrect', soundEnabled);
        if (phase === 'active') {
          registerMistake(currentTask);
          advance();
        } else if (phase === 'review') {
          setQueue((prev) => [...prev, currentTask]);
          setIndex((prev) => prev + 1);
          resetTaskInteraction();
        } else {
          advance();
        }
      }
    },
    [currentTask, soundEnabled, phase, registerMistake, advance, resetTaskInteraction]
  );

  const progressPercent =
    queue.length > 0 ? Math.round((index / queue.length) * 100) : 0;

  return {
    lesson,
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
    setIsFlipped,
    combo,
    sessionMistakes,
    completionSummary,
    startSession,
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

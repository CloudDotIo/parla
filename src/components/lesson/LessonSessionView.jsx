import { Flame, X } from 'lucide-react';
import { resolveTaskType } from '../../utils/lessonProcessor.js';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { TheoryTask } from './tasks/TheoryTask.jsx';
import { ChoiceTask } from './tasks/ChoiceTask.jsx';
import { ListeningTask } from './tasks/ListeningTask.jsx';
import { DialogueTask } from './tasks/DialogueTask.jsx';
import { SentenceTask } from './tasks/SentenceTask.jsx';
import { FlashcardTask } from './tasks/FlashcardTask.jsx';
import { FeedbackDrawer } from './FeedbackDrawer.jsx';
import { ReviewIntroView } from './ReviewIntroView.jsx';
import { LessonCompleteView } from './LessonCompleteView.jsx';

export function LessonSessionView({ session, language, speak }) {
  if (session.phase === 'review_intro') {
    return (
      <div className="lesson-shell">
        <ReviewIntroView
          mistakeCount={session.sessionMistakes.length}
          onStartReview={session.startReviewPhase}
          onSkip={session.skipReviewPhase}
        />
      </div>
    );
  }

  if (session.phase === 'complete') {
    return (
      <div className="lesson-shell">
        <LessonCompleteView summary={session.completionSummary} onDone={session.exitSession} />
      </div>
    );
  }

  const task = session.currentTask;
  if (!task) return null;

  const taskType = resolveTaskType(task);
  const isReview = session.phase === 'review';
  const isMistakeMode = session.sessionMode === 'mistakes';

  return (
    <div className="lesson-shell">
      <header className="lesson-topbar">
        <button
          type="button"
          onClick={session.exitSession}
          className="icon-btn"
          aria-label="Lektion beenden"
        >
          <X size={22} />
        </button>

        <div style={{ flex: 1 }}>
          <ProgressBar
            value={session.progressPercent}
            variant={isReview || isMistakeMode ? 'danger' : 'default'}
          />
        </div>

        {isReview ? (
          <span className="review-banner-pill">Wiederholung</span>
        ) : isMistakeMode ? (
          <span className="review-banner-pill">Stolperstellen</span>
        ) : session.combo >= 2 ? (
          <span key={`combo_${session.combo}`} className="combo-pill animate-combo">
            <Flame size={13} fill="currentColor" />
            {session.combo}x
          </span>
        ) : (
          <span className="lesson-step-label">
            {session.index + 1}/{session.queue.length}
          </span>
        )}
      </header>

      {session.milestoneToast && (
        <div key={session.milestoneToast.id} className="micro-toast" role="status">
          <Flame size={15} fill="currentColor" className="micro-toast__accent" />
          <span>{session.milestoneToast.text}</span>
        </div>
      )}

      <div className="lesson-stage no-scrollbar">
        {taskType === 'theory' && <TheoryTask key={task.id} task={task} speak={speak} />}

        {taskType === 'choice' && (
          <ChoiceTask
            key={`${task.id}_${session.index}`}
            task={task}
            selectedChoice={session.selectedChoice}
            feedback={session.feedback}
            speak={speak}
            onSelect={session.submitChoice}
          />
        )}

        {taskType === 'listening' && (
          <ListeningTask
            key={`${task.id}_${session.index}`}
            task={task}
            selectedChoice={session.selectedChoice}
            feedback={session.feedback}
            speak={speak}
            onSelect={session.submitChoice}
          />
        )}

        {taskType === 'dialogue' && (
          <DialogueTask
            key={`${task.id}_${session.index}`}
            task={task}
            selectedChoice={session.selectedChoice}
            feedback={session.feedback}
            speak={speak}
            onSelect={session.submitChoice}
          />
        )}

        {taskType === 'sentence' && (
          <SentenceTask
            key={`${task.id}_${session.index}`}
            task={task}
            selectedBlockIndices={session.selectedBlockIndices}
            selectedBlocks={session.selectedBlocks}
            feedback={session.feedback}
            speak={speak}
            onSelectBlock={session.toggleBlockIndex}
            onRemoveBlock={session.removeSelectedBlockAt}
          />
        )}

        {taskType === 'flashcard' && (
          <FlashcardTask
            key={`${task.id}_${session.index}`}
            task={task}
            hintToggleLabel={language.ui.hintToggleLabel}
            isFlipped={session.isFlipped}
            onToggleFlip={session.toggleFlip}
            speak={speak}
            onAnswer={session.answerFlashcard}
          />
        )}
      </div>

      {!session.feedback && taskType === 'theory' && (
        <div className="lesson-footer">
          <button type="button" onClick={session.advance} className="btn btn--primary btn--full">
            Verstanden
          </button>
        </div>
      )}

      {!session.feedback && taskType === 'sentence' && (
        <div className="lesson-footer">
          <button
            type="button"
            onClick={session.checkSentence}
            disabled={session.selectedBlocks.length === 0}
            className="btn btn--primary btn--full"
          >
            Überprüfen
          </button>
        </div>
      )}

      <FeedbackDrawer
        feedback={session.feedback}
        speak={speak}
        onContinue={session.advance}
      />
    </div>
  );
}

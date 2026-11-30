import { X } from 'lucide-react';
import { AudioButton } from '../common/AudioButton.jsx';
import { CelebrationBurst } from '../common/CelebrationBurst.jsx';

export function FeedbackDrawer({ feedback, speak, onContinue }) {
  const isCorrect = feedback?.status === 'correct';

  return (
    <div
      className={`feedback-drawer ${feedback ? 'is-open' : ''} ${
        isCorrect ? 'feedback-drawer--correct' : 'feedback-drawer--incorrect'
      }`}
      aria-live="polite"
    >
      {feedback && (
        <>
          <div className="feedback-drawer__top">
            <div
              className={`feedback-badge ${
                isCorrect ? 'feedback-badge--correct' : 'feedback-badge--incorrect'
              }`}
            >
              {isCorrect ? (
                <>
                  <CelebrationBurst variant="micro" />
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path className="check-draw-path" d="M5 13l4 4L19 7" />
                  </svg>
                </>
              ) : (
                <X size={22} strokeWidth={3} />
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                className={`feedback-title ${
                  isCorrect ? 'feedback-title--correct' : 'feedback-title--incorrect'
                }`}
              >
                {isCorrect ? 'Perfetto!' : 'Fast – schau kurz hin'}
              </div>

              {isCorrect && feedback.alternatives?.length > 0 && (
                <div className="feedback-detail">
                  Auch natürlich: <strong>{feedback.alternatives.join(' · ')}</strong>
                </div>
              )}

              {!isCorrect && feedback.solution && (
                <div className="feedback-solution">
                  <span>{feedback.solution}</span>
                  {feedback.solutionAudio && (
                    <AudioButton text={feedback.solutionAudio} speak={speak} size="sm" />
                  )}
                </div>
              )}

              {feedback.explanation && (
                <div className="feedback-detail">{feedback.explanation}</div>
              )}
            </div>
          </div>

          <div className="feedback-actions">
            <button
              type="button"
              onClick={onContinue}
              className={`btn btn--full ${isCorrect ? 'btn--success' : 'btn--danger'}`}
            >
              Weiter
            </button>
          </div>
        </>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AudioButton } from '../../common/AudioButton.jsx';

export function FlashcardTask({
  task,
  hintToggleLabel,
  isFlipped,
  onToggleFlip,
  speak,
  onAnswer,
}) {
  const [showPhonetic, setShowPhonetic] = useState(false);
  const frontText = task.front || '';
  const isLongFront = frontText.length > 18;
  const audioTarget = task.audioText || task.front;

  return (
    <div className="task-container animate-enter">
      <div className="task-kicker">Karteikarte · Aktiv abrufen</div>

      <div
        className="flip-stage flashcard-stage"
        onClick={onToggleFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleFlip();
          }
        }}
        aria-label="Karte umdrehen"
      >
        <div className={`flip-card ${isFlipped ? 'is-flipped' : ''}`}>
          {/* Vorderseite */}
          <div className="flip-face flashcard-surface">
            <div className="flashcard-top-bar">
              {task.phonetic ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowPhonetic((prev) => !prev);
                  }}
                  className="subtle-toggle"
                >
                  {showPhonetic ? <Eye size={14} /> : <EyeOff size={14} />}
                  <span>{hintToggleLabel || 'Hinweis'}</span>
                </button>
              ) : (
                <span />
              )}

              <AudioButton text={audioTarget} speak={speak} size="sm" />
            </div>

            <div className={`flashcard-front-text ${isLongFront ? 'flashcard-front-text--compact' : ''}`}>
              {frontText}
            </div>

            {showPhonetic && task.phonetic && (
              <div className="flashcard-phonetic animate-enter">{task.phonetic}</div>
            )}

            <span className="flashcard-flip-cue">Antippen zum Umdrehen</span>
          </div>

          {/* Rückseite */}
          <div className="flip-face flip-face--back flashcard-surface flashcard-surface--back">
            <div className="flashcard-top-bar">
              <span className="flashcard-flip-cue">Auflösung</span>
              <AudioButton text={audioTarget} speak={speak} size="sm" />
            </div>

            <div className="flashcard-back-title">{task.back}</div>

            {task.phonetic && (
              <div className="flashcard-phonetic">{task.phonetic}</div>
            )}

            {task.example && (
              <div className="flashcard-example-box" onClick={(e) => { e.stopPropagation(); speak(task.example); }}>
                <div className="flashcard-example-box__label">Im Satz (tippen für Audio)</div>
                <div className="flashcard-example-box__target">{task.example}</div>
                {task.exampleTranslation && (
                  <div className="flashcard-example-box__native">{task.exampleTranslation}</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flashcard-actions">
        <button type="button" onClick={() => onAnswer(false)} className="btn btn--secondary">
          Noch mal
        </button>
        <button type="button" onClick={() => onAnswer(true)} className="btn btn--success">
          Wusste ich
        </button>
      </div>
    </div>
  );
}

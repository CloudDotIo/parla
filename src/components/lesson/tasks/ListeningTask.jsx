import { useState } from 'react';
import { Check, Eye, EyeOff, Headphones, Volume2, X } from 'lucide-react';
import { AudioButton } from '../../common/AudioButton.jsx';

export function ListeningTask({ task, selectedChoice, feedback, speak, onSelect }) {
  const [showTranscript, setShowTranscript] = useState(false);
  const options = task._shuffledOptions || task.options || [];

  return (
    <div className="task-container animate-enter">
      <div className="task-kicker">Hörverständnis · Hör genau zu</div>

      <div className="listening-card">
        {task.context && <span className="dialogue-context">{task.context}</span>}

        <div style={{ color: 'var(--accent)', opacity: 0.9 }} aria-hidden="true">
          <Headphones size={34} />
        </div>

        <div className="listening-controls">
          <button
            type="button"
            onClick={() => speak(task.audioText, { slow: false })}
            className="listening-play-btn"
          >
            <Volume2 size={20} />
            <span>Anhören</span>
          </button>

          <AudioButton
            text={task.audioText}
            speak={speak}
            slow
            muted
            label="Langsam"
          />
        </div>

        {!feedback && (
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="subtle-toggle"
          >
            {showTranscript ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showTranscript ? 'Text ausblenden' : 'Text als Hilfe zeigen'}</span>
          </button>
        )}

        {(showTranscript || feedback) && (
          <div className="listening-transcript animate-enter">
            <div className="listening-transcript__target">„{task.audioText}“</div>
            {feedback && task.transcriptNative && (
              <div className="listening-transcript__native">{task.transcriptNative}</div>
            )}
          </div>
        )}
      </div>

      {task.prompt && (
        <p style={{ textAlign: 'center', fontSize: '0.94rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
          {task.prompt}
        </p>
      )}

      <div className="choice-list">
        {options.map((opt, idx) => {
          const isSelected = selectedChoice === opt;
          const isAnswer = opt === task.answer;

          let stateClass = '';
          if (feedback) {
            if (isAnswer) stateClass = 'is-correct';
            else if (isSelected) stateClass = 'is-wrong animate-shake';
            else stateClass = 'is-dimmed';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={feedback !== null}
              onClick={() => onSelect(opt)}
              className={`choice-btn ${stateClass}`}
            >
              <span>{opt}</span>
              {feedback && isAnswer && <Check size={18} strokeWidth={2.8} style={{ flexShrink: 0 }} />}
              {feedback && isSelected && !isAnswer && (
                <X size={18} strokeWidth={2.8} style={{ flexShrink: 0 }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

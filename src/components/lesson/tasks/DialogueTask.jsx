import { useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { AudioButton } from '../../common/AudioButton.jsx';

export function DialogueTask({ task, selectedChoice, feedback, speak, onSelect }) {
  const [showTranslation, setShowTranslation] = useState(false);
  const options = task._shuffledOptions || task.options || [];

  return (
    <div className="task-container animate-enter">
      <div className="task-kicker">Echtes Gespräch</div>

      <div className="dialogue-card">
        <div className="dialogue-meta">
          <span className="dialogue-context">{task.context || 'Alltagssituation'}</span>
          <AudioButton
            text={task.incoming?.target}
            speak={speak}
            size="sm"
            ariaLabel="Gesprächspartner anhören"
          />
        </div>

        <div className="dialogue-bubble">
          <div className="dialogue-speaker">{task.speaker || 'Gesprächspartner'}</div>
          <div className="dialogue-line">„{task.incoming?.target}“</div>
          {(showTranslation || feedback) && task.incoming?.native && (
            <div className="dialogue-translation">{task.incoming.native}</div>
          )}
        </div>

        <div className="dialogue-actions">
          <button
            type="button"
            onClick={() => setShowTranslation((prev) => !prev)}
            className="subtle-toggle"
          >
            {showTranslation ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showTranslation ? 'Übersetzung ausblenden' : 'Übersetzung zeigen'}</span>
          </button>

          <AudioButton
            text={task.incoming?.target}
            speak={speak}
            slow
            muted
            label="Langsam"
          />
        </div>
      </div>

      {task.prompt && (
        <p style={{ textAlign: 'center', fontSize: '0.94rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
          {task.prompt}
        </p>
      )}

      <div className="choice-list">
        {options.map((option, idx) => {
          const text = typeof option === 'string' ? option : option.text;
          const translation = typeof option === 'object' ? option.translation : null;
          const isSelected = selectedChoice === text;
          const isAnswer = text === task.answer;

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
              onClick={() => onSelect(text)}
              className={`choice-btn ${stateClass}`}
            >
              <div>
                <span>{text}</span>
                {feedback && translation && <span className="choice-btn__sub">{translation}</span>}
              </div>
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

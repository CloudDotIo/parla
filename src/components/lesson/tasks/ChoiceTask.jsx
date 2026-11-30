import { Check, X } from 'lucide-react';
import { AudioButton } from '../../common/AudioButton.jsx';

export function ChoiceTask({ task, selectedChoice, feedback, speak, onSelect }) {
  const options = task._shuffledOptions || task.options || [];
  const useTwoColGrid = options.length <= 4 && options.every((opt) => String(opt).length <= 16);

  return (
    <div className="task-container animate-enter">
      <div className="task-kicker">{task.promptLabel || 'Wähle die passende Antwort'}</div>

      {task.targetText ? (
        <div className="choice-showcase">
          <div className="choice-showcase__target">{task.targetText}</div>
          {task.hint && <div className="choice-showcase__hint">{task.hint}</div>}
          {(task.audioText || task.targetText) && (
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <AudioButton
                text={task.audioText || task.targetText}
                speak={speak}
                label="Anhören"
              />
              <AudioButton
                text={task.audioText || task.targetText}
                speak={speak}
                slow
                muted
                label="Langsam"
              />
            </div>
          )}
        </div>
      ) : (
        <h2 className="task-prompt">{task.prompt}</h2>
      )}

      {task.targetText && task.prompt && (
        <p style={{ textAlign: 'center', fontSize: '0.94rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>
          {task.prompt}
        </p>
      )}

      <div className={useTwoColGrid ? 'choice-grid' : 'choice-list'}>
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
              {feedback && isAnswer && <Check size={18} strokeWidth={2.8} />}
              {feedback && isSelected && !isAnswer && <X size={18} strokeWidth={2.8} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

import { BookOpen, Volume2 } from 'lucide-react';

export function TheoryTask({ task, speak }) {
  return (
    <div className="theory-card animate-enter">
      <div className="theory-header">
        <div className="theory-icon-wrap" aria-hidden="true">
          <BookOpen size={24} />
        </div>
        {task.badge && <div className="theory-badge">{task.badge}</div>}
        <h2 className="theory-title">{task.title}</h2>
      </div>

      {task.intro && <p className="theory-intro">{task.intro}</p>}

      {Array.isArray(task.points) && task.points.length > 0 && (
        <ul className="theory-points">
          {task.points.map((point, idx) => (
            <li key={idx} className="theory-point">
              {point}
            </li>
          ))}
        </ul>
      )}

      {Array.isArray(task.examples) && task.examples.length > 0 && (
        <div className="theory-examples">
          {task.examples.map((ex, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => speak(ex.audioText || ex.target)}
              className="theory-example-row"
            >
              <div>
                <div className="theory-example__target">{ex.target}</div>
                <div className="theory-example__native">{ex.native}</div>
                {ex.note && <span className="theory-example__note">{ex.note}</span>}
              </div>
              <Volume2 size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            </button>
          ))}
        </div>
      )}

      {task.tip && <div className="theory-tip">{task.tip}</div>}
    </div>
  );
}

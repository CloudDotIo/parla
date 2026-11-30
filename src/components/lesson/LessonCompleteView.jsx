import { Check } from 'lucide-react';

export function LessonCompleteView({ summary, onDone }) {
  if (!summary) return null;

  return (
    <div className="celebrate-screen animate-enter">
      <div className="celebrate-emblem">
        <Check size={38} strokeWidth={2.8} />
      </div>

      <h2 className="celebrate-title">Lektion gemeistert!</h2>
      <p className="celebrate-sub">{summary.title}</p>

      <div className="complete-stats">
        <div className="complete-stat">
          <div className="complete-stat__val">+{summary.earnedXp}</div>
          <div className="complete-stat__lbl">XP</div>
        </div>
        <div className="complete-stat">
          <div className="complete-stat__val">{summary.accuracy}%</div>
          <div className="complete-stat__lbl">Treffer</div>
        </div>
        <div className="complete-stat">
          <div className="complete-stat__val">+{summary.durationMinutes}m</div>
          <div className="complete-stat__lbl">Heute</div>
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: '300px', marginTop: '8px' }}>
        <button type="button" onClick={onDone} className="btn btn--success btn--full">
          Zurück zum Kursplan
        </button>
      </div>
    </div>
  );
}

import { RotateCcw } from 'lucide-react';

export function ReviewIntroView({ mistakeCount, onStartReview, onSkip }) {
  return (
    <div className="celebrate-screen animate-enter">
      <div className="celebrate-emblem celebrate-emblem--review">
        <RotateCcw size={34} />
      </div>

      <h2 className="celebrate-title">Kurz festigen!</h2>
      <p className="celebrate-sub">
        Du hast die Lektion geschafft – bei{' '}
        <strong style={{ color: 'var(--danger-ink)' }}>
          {mistakeCount} {mistakeCount === 1 ? 'Aufgabe' : 'Aufgaben'}
        </strong>{' '}
        war es noch knapp. Wiederhole sie kurz, damit sie wirklich sitzen.
      </p>

      <div style={{ width: '100%', maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
        <button type="button" onClick={onStartReview} className="btn btn--primary btn--full">
          Fehler wiederholen
        </button>
        <button type="button" onClick={onSkip} className="btn btn--ghost btn--full">
          Überspringen
        </button>
      </div>
    </div>
  );
}

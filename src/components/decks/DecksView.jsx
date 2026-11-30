import { ChevronRight, Layers, Loader2, RotateCcw } from 'lucide-react';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { StateMessage } from '../common/StateMessage.jsx';

export function DecksView({
  language,
  decks,
  deckCardIds = {},
  deckProgress = {},
  practiceableMistakeCount = 0,
  loadingDecks,
  loadingCards,
  error,
  onStartDeck,
  onStartMistakePractice,
}) {
  if (error) {
    return (
      <StateMessage
        type="error"
        title="Decks konnten nicht geladen werden"
        message={error}
      />
    );
  }

  if (loadingDecks) {
    return <StateMessage type="loading" message="Lade Karten-Decks…" />;
  }

  return (
    <div className="view-scroll no-scrollbar animate-enter">
      <div className="view-stack">
        <header className="section-banner">
          <div>
            <div className="section-banner__eyebrow">{language.ui.decksEyebrow}</div>
            <h1 className="section-banner__title">{language.ui.decksTitle}</h1>
            <p className="section-banner__desc">{language.ui.decksSubtitle}</p>
          </div>
          <div className="section-banner__icon" aria-hidden="true">
            <Layers size={23} />
          </div>
        </header>

        {practiceableMistakeCount > 0 && (
          <button
            type="button"
            onClick={onStartMistakePractice}
            className="mistake-cta-card"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="setting-icon setting-icon--danger">
                <RotateCcw size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--danger-ink)' }}>
                  Stolperstellen-Training
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                  {practiceableMistakeCount}{' '}
                  {practiceableMistakeCount === 1 ? 'Aufgabe wartet' : 'Aufgaben warten'} auf
                  Wiederholung
                </div>
              </div>
            </div>
            <ChevronRight size={19} style={{ color: 'var(--danger-ink)', flexShrink: 0 }} />
          </button>
        )}

        <div className="module-lessons">
          {decks.map((deck) => {
            const cardIds = deckCardIds[deck.id] || [];
            const total = cardIds.length || deck.cardCount || 0;
            const mastered = cardIds.filter(
              (id) => (deckProgress[id]?.level || 0) >= 2
            ).length;
            const masteryPct = total > 0 ? Math.round((mastered / total) * 100) : 0;

            return (
              <button
                key={deck.id}
                type="button"
                disabled={loadingCards}
                onClick={() => onStartDeck(deck)}
                className="deck-card"
              >
                <div className="deck-card__top">
                  <h2 className="deck-card__title">{deck.title}</h2>
                  <span className="deck-count">
                    {loadingCards ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      `${deck.cardCount} Karten`
                    )}
                  </span>
                </div>
                <p className="deck-card__desc">{deck.description}</p>

                {total > 0 && (
                  <div className="deck-mastery-row">
                    <div className="deck-mastery-row__meta">
                      <span>
                        {mastered} / {total} gemeistert
                      </span>
                      <span>{masteryPct}%</span>
                    </div>
                    <ProgressBar
                      value={masteryPct}
                      variant={masteryPct === 100 ? 'success' : 'default'}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

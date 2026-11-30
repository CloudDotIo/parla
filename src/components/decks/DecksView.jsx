import { Layers, Loader2 } from 'lucide-react';
import { StateMessage } from '../common/StateMessage.jsx';

export function DecksView({
  language,
  decks,
  loadingDecks,
  loadingCards,
  error,
  onStartDeck,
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

        <div className="module-lessons">
          {decks.map((deck) => (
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
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { AudioButton } from '../common/AudioButton.jsx';
import { playSoundEffect } from '../../services/soundEffects.js';

export function DeckSessionView({
  session,
  speak,
  soundEnabled,
  onRateCard,
  onRecordMistake,
  onCompleteDeck,
  onExit,
}) {
  const [queue, setQueue] = useState(() => session.cards);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [ratingsCount, setRatingsCount] = useState(0);
  const [goodRatingsCount, setGoodRatingsCount] = useState(0);
  const [completedStats, setCompletedStats] = useState(null);

  if (completedStats) {
    const totalXp = completedStats.totalEarnedXp ?? completedStats.earnedXp ?? 0;
    const eloDelta = completedStats.eloDelta || 0;

    return (
      <div className="lesson-shell">
        <div className="celebrate-screen animate-enter">
          <div className="celebrate-emblem">
            <Check size={36} strokeWidth={2.8} />
          </div>
          <h2 className="celebrate-title">Deck abgeschlossen!</h2>
          <p className="celebrate-sub">{session.title}</p>
          <div className="complete-stats">
            <div className="complete-stat">
              <div className="complete-stat__val">+{totalXp}</div>
              <div className="complete-stat__lbl">XP</div>
            </div>
            <div className="complete-stat">
              <div className="complete-stat__val">
                {eloDelta > 0 ? `+${eloDelta}` : eloDelta}
              </div>
              <div className="complete-stat__lbl">Elo ({completedStats.newElo})</div>
            </div>
            <div className="complete-stat">
              <div className="complete-stat__val">+{completedStats.minutes}m</div>
              <div className="complete-stat__lbl">Heute</div>
            </div>
          </div>

          {completedStats.questBonusXp > 0 && (
            <div className="reward-chips">
              <span className="reward-chip reward-chip--pos">
                Tages-Quest +{completedStats.questBonusXp} XP
              </span>
            </div>
          )}

          <div style={{ width: '100%', maxWidth: '300px', marginTop: '8px' }}>
            <button type="button" onClick={onExit} className="btn btn--success btn--full">
              Zurück zu den Decks
            </button>
          </div>
        </div>
      </div>
    );
  }

  const card = queue[index];
  if (!card) return null;

  const progress = Math.round((index / queue.length) * 100);
  const isLongFront = (card.front || '').length > 16;
  const audioTarget = card.audioText || card.front;

  const handleRate = (rating) => {
    setIsFlipped(false);
    if (onRateCard) onRateCard(card.id, rating);

    const nextRatings = ratingsCount + 1;
    const nextGood = goodRatingsCount + (rating === 'again' ? 0 : 1);
    setRatingsCount(nextRatings);
    setGoodRatingsCount(nextGood);

    setTimeout(() => {
      let nextQueue = queue;
      if (rating === 'again') {
        playSoundEffect('incorrect', soundEnabled);
        onRecordMistake(card);
        nextQueue = [...queue, card];
        setQueue(nextQueue);
      } else {
        playSoundEffect('correct', soundEnabled);
      }

      if (index < nextQueue.length - 1) {
        setIndex((prev) => prev + 1);
      } else {
        const accuracy = Math.round((nextGood / nextRatings) * 100);
        const stats = onCompleteDeck(session.cards.length, accuracy);
        playSoundEffect('complete', soundEnabled);
        setCompletedStats(stats);
      }
    }, 220);
  };

  return (
    <div className="lesson-shell">
      <header className="lesson-topbar">
        <button
          type="button"
          onClick={onExit}
          className="icon-btn"
          aria-label="Deck verlassen"
        >
          <X size={22} />
        </button>

        <div style={{ flex: 1 }}>
          <ProgressBar value={progress} variant="default" />
        </div>

        <span className="lesson-step-label">
          {index + 1}/{queue.length}
        </span>
      </header>

      <div className="lesson-stage no-scrollbar">
        <div className="task-container animate-enter">
          <div className="task-kicker">{session.title}</div>

          <div
            className="flip-stage flashcard-stage"
            style={{ height: '370px' }}
            onClick={() => setIsFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFlipped((prev) => !prev);
              }
            }}
            aria-label="Karte umdrehen"
          >
            <div className={`flip-card ${isFlipped ? 'is-flipped' : ''}`}>
              <div className="flip-face flashcard-surface">
                <div className="flashcard-top-bar">
                  {card.tag ? <span className="lesson-pill">{card.tag}</span> : <span />}
                  <AudioButton text={audioTarget} speak={speak} size="sm" />
                </div>

                <div
                  className={`flashcard-front-text ${
                    isLongFront ? 'flashcard-front-text--compact' : ''
                  }`}
                >
                  {card.front}
                </div>

                {card.subtitle && (
                  <div className="choice-showcase__hint">{card.subtitle}</div>
                )}

                <span className="flashcard-flip-cue">Antippen zum Aufdecken</span>
              </div>

              <div className="flip-face flip-face--back flashcard-surface flashcard-surface--back">
                <div className="flashcard-top-bar">
                  <span className="flashcard-flip-cue">Bedeutung</span>
                  <AudioButton text={audioTarget} speak={speak} size="sm" />
                </div>

                <div className="flashcard-back-title">{card.back}</div>

                {Array.isArray(card.fields) && card.fields.length > 0 && (
                  <div className="card-fields-grid">
                    {card.fields.map((field, idx) => (
                      <div key={idx} className="card-field">
                        <div className="card-field__label">{field.label}</div>
                        <div className="card-field__value">{field.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                {card.example && (
                  <div
                    className="flashcard-example-box"
                    onClick={(e) => {
                      e.stopPropagation();
                      speak(card.example);
                    }}
                  >
                    <div className="flashcard-example-box__label">Beispiel (tippen für Audio)</div>
                    <div className="flashcard-example-box__target">{card.example}</div>
                    {card.exampleTranslation && (
                      <div className="flashcard-example-box__native">
                        {card.exampleTranslation}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isFlipped && (
        <div className="lesson-footer animate-enter">
          <div className="srs-actions">
            <button
              type="button"
              onClick={() => handleRate('again')}
              className="srs-btn srs-btn--again"
            >
              <span>Nochmal</span>
              <span className="srs-btn__sub">Kommt erneut</span>
            </button>
            <button
              type="button"
              onClick={() => handleRate('good')}
              className="srs-btn srs-btn--good"
            >
              <span>Gut</span>
              <span className="srs-btn__sub">Gemerkt</span>
            </button>
            <button
              type="button"
              onClick={() => handleRate('easy')}
              className="srs-btn srs-btn--easy"
            >
              <span>Leicht</span>
              <span className="srs-btn__sub">Sitzt sicher</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

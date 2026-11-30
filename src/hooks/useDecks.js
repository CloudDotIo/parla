import { useState, useEffect, useCallback } from 'react';
import { fetchJsonCached } from '../services/dataLoader.js';

/**
 * Sprachunabhängiger Hook für SRS-Karten-Decks.
 * Lädt Manifest und Karten-IDs vor, damit die Deck-Übersicht echten Fortschritt
 * (z. B. 11/15 gemeistert) direkt anzeigen kann.
 */
export function useDecks(decksManifestUrl) {
  const [decks, setDecks] = useState([]);
  const [deckCardIds, setDeckCardIds] = useState({});
  const [loadingDecks, setLoadingDecks] = useState(true);
  const [loadingCards, setLoadingCards] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    fetchJsonCached(decksManifestUrl)
      .then(async (data) => {
        const list = Array.isArray(data) ? data : [];
        if (!active) return;
        setDecks(list);
        setLoadingDecks(false);

        const idMap = {};
        await Promise.all(
          list.map(async (deck) => {
            try {
              const deckData = await fetchJsonCached(deck.file);
              idMap[deck.id] = (deckData.cards || []).map((c) => c.id);
            } catch {
              idMap[deck.id] = [];
            }
          })
        );
        if (active) {
          setDeckCardIds(idMap);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoadingDecks(false);
        }
      });

    return () => {
      active = false;
    };
  }, [decksManifestUrl]);

  const loadDeckCards = useCallback(async (deckFile) => {
    setLoadingCards(true);
    try {
      const data = await fetchJsonCached(deckFile);
      return data.cards || [];
    } catch (err) {
      console.error('Deck Ladefehler:', err);
      return null;
    } finally {
      setLoadingCards(false);
    }
  }, []);

  return { decks, deckCardIds, loadDeckCards, loadingDecks, loadingCards, error };
}

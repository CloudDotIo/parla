import { useState, useEffect, useCallback } from 'react';
import { fetchJsonCached } from '../services/dataLoader.js';

/**
 * Sprachunabhängiger Hook für SRS-Karten-Decks (ersetzt das frühere `useKanji`).
 */
export function useDecks(decksManifestUrl) {
  const [decks, setDecks] = useState([]);
  const [loadingDecks, setLoadingDecks] = useState(true);
  const [loadingCards, setLoadingCards] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    fetchJsonCached(decksManifestUrl)
      .then((data) => {
        if (active) {
          setDecks(Array.isArray(data) ? data : []);
          setLoadingDecks(false);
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

  return { decks, loadDeckCards, loadingDecks, loadingCards, error };
}

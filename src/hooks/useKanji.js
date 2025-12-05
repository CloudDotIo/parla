import { useState, useEffect } from 'react';

export const useKanji = () => {
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(false);

  // 1. Lade die Liste aller Decks beim Start
  useEffect(() => {
    fetch('/data/kanji_manifest.json')
      .then(res => res.json())
      .then(data => setDecks(data))
      .catch(err => console.error("Kanji Manifest Fehler:", err));
  }, []);

  // 2. Lade ein spezifisches Deck (die Karten), wenn man draufklickt
  const loadDeckContent = async (filename) => {
    setLoading(true);
    try {
      const res = await fetch(filename);
      const data = await res.json();
      setLoading(false);
      return data.cards; // Gibt nur die Karten zurück
    } catch (err) {
      console.error("Deck Ladefehler:", err);
      setLoading(false);
      return null;
    }
  };

  return { decks, loadDeckContent, loading };
};
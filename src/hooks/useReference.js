import { useState, useEffect } from 'react';
import { fetchJsonCached } from '../services/dataLoader.js';

/**
 * Lädt den sprachspezifischen Sprach-Guide (Aussprache, Grammatik-Tabellen oder Zeichentabelle).
 */
export function useReference(referenceUrl) {
  const [referenceData, setReferenceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    fetchJsonCached(referenceUrl)
      .then((data) => {
        if (active) {
          setReferenceData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [referenceUrl]);

  return { referenceData, loading, error };
}

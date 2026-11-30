import { useState, useEffect } from 'react';
import { fetchJsonCached } from '../services/dataLoader.js';

/**
 * Sammelt automatisch alle Vokabeln aus den Curriculum-Modulen für das Lexikon.
 */
export function useDictionary(manifest, enabled) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !manifest?.modules || entries.length > 0) return;

    let active = true;

    const loadAllVocab = async () => {
      setLoading(true);
      const collected = new Map();

      for (const mod of manifest.modules) {
        try {
          const data = await fetchJsonCached(mod.contentFile);
          if (!data?.lessons) continue;

          Object.entries(data.lessons).forEach(([lessonId, lesson]) => {
            const uniqueLessonId = `${mod.id}_${lessonId}`;
            if (!Array.isArray(lesson.vocabulary)) return;

            lesson.vocabulary.forEach((word) => {
              const key = (word.term || '').toLowerCase();
              if (!key || collected.has(key)) return;
              collected.set(key, {
                ...word,
                lessonId: uniqueLessonId,
                moduleTitle: mod.title,
              });
            });
          });
        } catch (err) {
          console.error('Fehler beim Laden der Lexikon-Daten:', err);
        }
      }

      if (active) {
        setEntries(Array.from(collected.values()));
        setLoading(false);
      }
    };

    loadAllVocab();

    return () => {
      active = false;
    };
  }, [enabled, manifest, entries.length]);

  return { entries, loading };
}

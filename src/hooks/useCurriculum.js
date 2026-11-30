import { useState, useEffect, useCallback } from 'react';
import { fetchJsonCached } from '../services/dataLoader.js';

/**
 * Lädt das Kurs-Manifest und dynamisch die einzelnen Modul-Dateien für die aktive Sprache.
 */
export function useCurriculum(manifestUrl) {
  const [manifest, setManifest] = useState(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    fetchJsonCached(manifestUrl)
      .then((data) => {
        if (active) {
          setManifest(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      });

    return () => {
      active = false;
    };
  }, [manifestUrl]);

  const loadLessonContent = useCallback(async (moduleMeta, lessonId) => {
    if (!moduleMeta?.contentFile) return null;
    setLoadingLesson(true);
    try {
      const moduleData = await fetchJsonCached(moduleMeta.contentFile);
      return moduleData.lessons?.[lessonId] || null;
    } catch (err) {
      console.error('Fehler beim Laden der Lektion:', err);
      return null;
    } finally {
      setLoadingLesson(false);
    }
  }, []);

  return { manifest, loadLessonContent, loadingLesson, error };
}
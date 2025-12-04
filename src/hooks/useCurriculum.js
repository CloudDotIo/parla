import { useState, useEffect } from 'react';

export const useCurriculum = () => {
  const [manifest, setManifest] = useState(null);
  const [activeMonthData, setActiveMonthData] = useState(null);
  const [loading, setLoading] = useState(false);

  // 1. Manifest laden beim Start
  useEffect(() => {
    fetch('/data/curriculum_manifest.json')
      .then(res => res.json())
      .then(data => setManifest(data))
      .catch(err => console.error("Manifest konnte nicht geladen werden:", err));
  }, []);

  // 2. Inhalte dynamisch laden
  const loadLessonContent = async (monthId, lessonId) => {
    // Wenn Daten schon da sind (Cache), direkt zurückgeben
    if (activeMonthData && activeMonthData.monthId === monthId) {
      return activeMonthData.lessons[lessonId];
    }

    setLoading(true);
    try {
      // Dynamisch die richtige Datei laden
      const response = await fetch(`/data/${monthId}.json`);
      const data = await response.json();
      
      setActiveMonthData(data); // Im State speichern
      setLoading(false);
      
      return data.lessons[lessonId];
    } catch (error) {
      console.error("Fehler beim Laden der Lektion:", error);
      setLoading(false);
      return null;
    }
  };

  return { manifest, loadLessonContent, loading };
};
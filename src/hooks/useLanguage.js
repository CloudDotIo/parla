import { useEffect, useCallback, useMemo } from 'react';
import { getActiveLanguageConfig } from '../config/activeLanguage.js';
import { warmUpSpeech, speakText } from '../services/speech.js';

/**
 * Stellt die aktive Sprach-Konfiguration bereit, setzt Theme-Variablen,
 * Dokument-Titel und liefert eine vorkonfigurierte `speak`-Funktion.
 */
export function useLanguage(slowSpeechDefault = false) {
  const language = useMemo(() => getActiveLanguageConfig(), []);

  useEffect(() => {
    warmUpSpeech();

    if (typeof document !== 'undefined') {
      document.title = `${language.appName} – ${language.appSubtitle}`;
      const root = document.documentElement;
      Object.entries(language.theme || {}).forEach(([prop, value]) => {
        root.style.setProperty(prop, value);
      });
    }
  }, [language]);

  const speak = useCallback(
    (text, options = {}) => {
      const slow = options.slow ?? slowSpeechDefault;
      speakText(text, language.speech, { slow });
    },
    [language.speech, slowSpeechDefault]
  );

  return { language, speak };
}

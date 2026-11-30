import { useEffect, useCallback, useMemo } from 'react';
import { getActiveLanguageConfig } from '../config/activeLanguage.js';
import { warmUpSpeech, speakText } from '../services/speech.js';

/**
 * Stellt die aktive Sprach-Konfiguration bereit, setzt Hell/Dunkel-Theme,
 * sprachspezifische Akzent-Tokens, Dokument-Titel und die `speak`-Funktion.
 */
export function useLanguage({ slowSpeech = false, darkMode = false } = {}) {
  const language = useMemo(() => getActiveLanguageConfig(), []);

  useEffect(() => {
    warmUpSpeech();

    if (typeof document !== 'undefined') {
      document.title = `${language.appName} – ${language.appSubtitle}`;
      const root = document.documentElement;
      const mode = darkMode ? 'dark' : 'light';
      root.setAttribute('data-theme', mode);

      const themeOverrides = language.theme?.[mode] || (mode === 'light' ? language.theme : null);
      if (themeOverrides && typeof themeOverrides === 'object') {
        Object.entries(themeOverrides).forEach(([prop, value]) => {
          if (prop.startsWith('--') && typeof value === 'string') {
            root.style.setProperty(prop, value);
          }
        });
      }

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', darkMode ? '#191613' : '#F6F2EA');
      }
    }
  }, [language, darkMode]);

  const speak = useCallback(
    (text, options = {}) => {
      const slow = options.slow ?? slowSpeech;
      speakText(text, language.speech, { slow });
    },
    [language.speech, slowSpeech]
  );

  return { language, speak };
}

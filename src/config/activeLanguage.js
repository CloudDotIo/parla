import { LANGUAGES } from './languages/index.js';

/**
 * Einzige Stelle, um die aktive Sprache der App umzuschalten.
 * Optional per Vite-Umgebungsvariable `VITE_LANGUAGE` überschreibbar.
 */
export const ACTIVE_LANGUAGE_ID = import.meta.env?.VITE_LANGUAGE || 'it';

export function getActiveLanguageConfig() {
  return LANGUAGES[ACTIVE_LANGUAGE_ID] || LANGUAGES.it;
}

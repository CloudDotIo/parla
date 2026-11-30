/**
 * Sprachunabhängiger Text-to-Speech Service (Web Speech API).
 * Liest Locale, bevorzugte Stimmen und Sprechtempo aus der aktiven Sprach-Config.
 */

let activeUtterance = null;
let initialized = false;

export function warmUpSpeech() {
  if (initialized || typeof window === 'undefined' || !window.speechSynthesis) return;
  initialized = true;

  const loadVoices = () => {
    window.speechSynthesis.getVoices();
  };

  loadVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
}

export function stopSpeech() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  activeUtterance = null;
}

/**
 * Spricht einen Text in der konfigurierten Zielsprache.
 * @param {string} text
 * @param {object} speechConfig - aus `languageConfig.speech`
 * @param {{ slow?: boolean }} [options]
 */
export function speakText(text, speechConfig, options = {}) {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const lang = speechConfig?.lang || 'it-IT';
  const langPrefix = lang.split('-')[0].toLowerCase();

  utterance.lang = lang;
  utterance.rate = options.slow
    ? speechConfig?.slowRate ?? 0.72
    : speechConfig?.defaultRate ?? 0.92;
  utterance.volume = 1;

  const voices = window.speechSynthesis.getVoices();
  const preferred = speechConfig?.preferredVoices || [];

  const matchedVoice =
    preferred
      .map((name) => voices.find((v) => v.name.toLowerCase().includes(name.toLowerCase())))
      .find(Boolean) ||
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));

  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  // Referenz halten verhindert vorzeitiges Garbage-Collecting in Safari/iOS
  activeUtterance = utterance;
  utterance.onend = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
  };
  utterance.onerror = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
  };

  window.speechSynthesis.speak(utterance);
}

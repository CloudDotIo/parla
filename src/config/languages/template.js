/**
 * Language Pack Starter Template
 *
 * So fügst du eine neue Sprache (z. B. Spanisch, Französisch, Japanisch) hinzu:
 * 1. Kopiere diese Datei nach `src/config/languages/<code >.js` (z. B. `es.js`).
 * 2. Erstelle die JSON-Daten unter `public/data/<code>/`:
 *      - `curriculum_manifest.json` + Modul-Dateien (`module_1.json`, ...)
 *      - `decks_manifest.json` + Deck-Dateien (`decks/*.json`)
 *      - `reference.json` (unterstützt `phonetics`, `table` und `character_grid`)
 * 3. Registriere die neue Config in `src/config/languages/index.js`.
 * 4. Setze `ACTIVE_LANGUAGE_ID` in `src/config/activeLanguage.js` auf deinen Code.
 */
export const languageTemplate = {
  id: 'xx',
  appName: 'SprachApp',
  appSubtitle: 'Alltagssprache lernen',
  brandInitial: 'S',

  targetLanguage: {
    name: 'Zielsprache',
    nativeName: 'Native Name',
    code: 'xx',
    locale: 'xx-XX',
  },

  sourceLanguage: {
    name: 'Deutsch',
    code: 'de',
  },

  speech: {
    lang: 'xx-XX',
    preferredVoices: [],
    defaultRate: 0.9,
    slowRate: 0.72,
  },

  dailyGoalMinutes: 20,

  theme: {
    light: {
      '--accent': '#C25238',
      '--accent-hover': '#AE452D',
      '--accent-ledge': '#8F3520',
      '--accent-soft': '#F9EAE5',
      '--accent-border': '#E8C2B6',
      '--accent-ink': '#993A24',
      '--hero-bg': '#2E3B32',
    },
    dark: {
      '--accent': '#D9684B',
      '--accent-hover': '#E3785C',
      '--accent-ledge': '#9A3B23',
      '--accent-soft': 'rgba(217, 104, 75, 0.16)',
      '--accent-border': 'rgba(217, 104, 75, 0.38)',
      '--accent-ink': '#F29B84',
      '--hero-bg': '#243028',
    },
  },

  ribbonColors: null,

  dataPaths: {
    curriculumManifest: '/data/xx/curriculum_manifest.json',
    decksManifest: '/data/xx/decks_manifest.json',
    reference: '/data/xx/reference.json',
  },

  tabs: [
    { id: 'home', icon: 'home', label: 'Lernen' },
    { id: 'reference', icon: 'guide', label: 'Guide' },
    { id: 'decks', icon: 'decks', label: 'Decks' },
    { id: 'dictionary', icon: 'dictionary', label: 'Lexikon' },
    { id: 'profile', icon: 'profile', label: 'Profil' },
  ],

  ui: {
    heroEyebrow: 'Alltags-Kurs',
    heroTitle: 'Dein 20-Min Plan',
    heroSubtitle: 'Schritt für Schritt sicher durch den Alltag.',
    hintToggleLabel: 'Aussprache',
    decksEyebrow: 'Aktives Wiederholen',
    decksTitle: 'Karten-Decks',
    decksSubtitle: 'Wichtige Vokabeln und Ausdrücke gezielt festigen.',
    referenceTitle: 'Sprach-Guide',
    referenceSubtitle: 'Nachschlagewerk mit Audio-Beispielen.',
    dictionaryTitle: 'Lexikon',
    dictionaryPlaceholder: 'Wort suchen…',
    progressSubtitle: 'Lernplan',
  },

  skillLevels: [
    { minLessons: 10, title: 'Fortgeschritten', description: 'Du bewegst dich sicher durch den Alltag.' },
    { minLessons: 3, title: 'Entdecker', description: 'Die Grundlagen sitzen bereits.' },
    { minLessons: 0, title: 'Neustart', description: 'Starte mit deiner ersten Lektion.' },
  ],

  ranks: [
    { id: 'bronze', name: 'Bronze', nativeName: '', minElo: 0, minLevel: 1 },
    { id: 'silver', name: 'Silber', nativeName: '', minElo: 950, minLevel: 5 },
    { id: 'gold', name: 'Gold', nativeName: '', minElo: 1150, minLevel: 10 },
    { id: 'platinum', name: 'Platin', nativeName: '', minElo: 1380, minLevel: 15 },
    { id: 'diamond', name: 'Diamant', nativeName: '', minElo: 1620, minLevel: 20 },
  ],

  defaultChoicePool: [],
};

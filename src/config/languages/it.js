/**
 * Language Pack: Italiano (für deutschsprachige Lernende)
 *
 * Alle sprachspezifischen Einstellungen, UI-Texte, Sprachausgabe, Level-Stufen
 * und Farb-Akzente leben hier. Um eine neue Sprache hinzuzufügen, kopiere
 * `template.js`, passe die Werte an und registriere sie in `index.js`.
 */
export const italianConfig = {
  id: 'it',
  appName: 'Parla',
  appSubtitle: 'Italienisch für den Alltag',
  brandInitial: 'P',

  targetLanguage: {
    name: 'Italienisch',
    nativeName: 'Italiano',
    code: 'it',
    locale: 'it-IT',
  },

  sourceLanguage: {
    name: 'Deutsch',
    code: 'de',
  },

  speech: {
    lang: 'it-IT',
    preferredVoices: ['Alice', 'Federica', 'Luca', 'Google italiano', 'Microsoft Elsa', 'Paola'],
    defaultRate: 0.92,
    slowRate: 0.72,
  },

  dailyGoalMinutes: 20,

  /**
   * Optionale Theme-Overrides (CSS Custom Properties) für Hell & Dunkel.
   * Terracotta, Toskana-Olive & warmes Zypressengrün für Italienisch.
   */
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

  /**
   * 3-Streifen-Akzent im Hero-Banner (optional; null zum Ausblenden).
   */
  ribbonColors: ['#4D8256', '#F4EFE6', '#C25238'],

  dataPaths: {
    curriculumManifest: '/data/it/curriculum_manifest.json',
    decksManifest: '/data/it/decks_manifest.json',
    reference: '/data/it/reference.json',
  },

  /**
   * Konfiguriert die 5 Bottom-Nav-Tabs (Positionen bleiben einheitlich,
   * Beschriftung und Icons passen sich der jeweiligen Sprache an).
   */
  tabs: [
    { id: 'home', icon: 'home', label: 'Lernen' },
    { id: 'reference', icon: 'guide', label: 'Guide' },
    { id: 'decks', icon: 'decks', label: 'Decks' },
    { id: 'dictionary', icon: 'dictionary', label: 'Lexikon' },
    { id: 'profile', icon: 'profile', label: 'Profil' },
  ],

  ui: {
    heroEyebrow: 'Alltags-Kurs · Italienisch',
    heroTitle: 'Dein 20-Min Plan',
    heroSubtitle: 'Echte Situationen statt Lehrbuch-Floskeln.',
    hintToggleLabel: 'Aussprache',
    decksEyebrow: 'Aktives Wiederholen',
    decksTitle: 'Karten-Decks',
    decksSubtitle: 'Die wichtigsten Verben, Zauberwörter und Stolperfallen im Karteikarten-Modus.',
    referenceTitle: 'Sprach-Guide',
    referenceSubtitle: 'Aussprache-Schlüssel, Artikel & Verbformen zum Nachschlagen — tippe zum Anhören.',
    dictionaryTitle: 'Lexikon',
    dictionaryPlaceholder: 'Suche auf Italienisch oder Deutsch…',
    progressSubtitle: 'Alltags-Curriculum',
  },

  skillLevels: [
    {
      minLessons: 24,
      title: 'Alltagsfit auf Italienisch',
      description: 'Du meisterst Gespräche, Pläne, kleine Probleme und den typischen Alltagston – ganz ohne Lehrbuch-Steifheit.',
    },
    {
      minLessons: 18,
      title: 'Piazza-Plauderer',
      description: 'Du erzählst von gestern, sagst deine Meinung, verabredest dich und klärst Missverständnisse souverän.',
    },
    {
      minLessons: 12,
      title: 'Alltags-Entdecker',
      description: 'Zug, Markt, Trattoria und Hotel laufen sicher – du stellst eigene Sätze flexibel zusammen.',
    },
    {
      minLessons: 6,
      title: 'Bar-Stammgast',
      description: 'Bestellen, bezahlen, nach dem Weg fragen und dich vorstellen klappen wie selbstverständlich.',
    },
    {
      minLessons: 2,
      title: 'Erster Espresso',
      description: 'Die wichtigsten Höflichkeitsformen und deine ersten echten Alltagssätze sitzen bereits.',
    },
    {
      minLessons: 0,
      title: 'Angekommen',
      description: 'Deine Reise beginnt: In der ersten Lektion lernst du direkt, wie du freundlich ins Gespräch startest.',
    },
  ],

  ranks: [
    { id: 'bronze', name: 'Bronze', nativeName: 'Bronzo', minElo: 0, minLevel: 1 },
    { id: 'silver', name: 'Silber', nativeName: 'Argento', minElo: 950, minLevel: 5 },
    { id: 'gold', name: 'Gold', nativeName: 'Oro', minElo: 1150, minLevel: 10 },
    { id: 'platinum', name: 'Platin', nativeName: 'Platino', minElo: 1380, minLevel: 15 },
    { id: 'diamond', name: 'Diamant', nativeName: 'Diamante', minElo: 1620, minLevel: 20 },
  ],

  defaultChoicePool: ['Buongiorno', 'Grazie mille', 'Scusi', 'Per favore', 'Prego', 'Arrivederci'],
};

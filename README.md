# Parla – Alltagstaugliches Sprachenlernen (Italienisch)

Eine spielerische, modular aufgebaute Web-App zum Sprachenlernen, aktuell vorkonfiguriert für **Italienisch im Alltag**.

Der Fokus liegt auf echten Alltagssituationen statt endloser Lehrbuch-Floskeln: Vom ersten Espresso am Tresen über Zugtickets, Markt-Einkäufe, Arzt/Apotheke und Verabredungen bis hin zu typischen italienischen Füllwörtern (*allora, dai, magari, figurati*).

---

## Projektstruktur & Architektur

Die App trennt **sprachunabhängige Kernlogik**, **Sprachpakete (Konfiguration + JSON-Inhalte)** und **UI-Komponenten** sauber voneinander:

```text
src/
├── config/
│   ├── activeLanguage.js          # Einzige Stelle zum Umschalten der aktiven Sprache
│   └── languages/
│       ├── index.js               # Registry aller Sprachpakete
│       ├── it.js                  # Aktives Sprachpaket: Italienisch
│       └── template.js            # Kopiervorlage für neue Sprachen
├── services/
│   ├── dataLoader.js              # Gecachter JSON-Loader
│   ├── speech.js                  # Sprachunabhängige TTS-Ausgabe (Web Speech API)
│   ├── soundEffects.js            # Optionale dezente Feedback-Klänge
│   └── storage.js                 # Namespaced LocalStorage + echte Streak-Berechnung
├── utils/
│   ├── shuffle.js                 # Fisher-Yates & schwierigkeitsbasiertes Mischen
│   └── lessonProcessor.js         # Lektions-Aufbereitung, Antwort-Prüfung, Fehler-Labels
├── hooks/
│   ├── useLanguage.js             # Wendet Theme-Tokens, Titel & TTS-Config an
│   ├── useProgress.js             # Fortschritt, XP, echte Tagesminuten, Streak, Fehler
│   ├── useCurriculum.js           # Lädt Kursplan & Modul-Lektionen
│   ├── useDecks.js                # Lädt SRS-Karten-Decks
│   ├── useReference.js            # Lädt Sprach-Guide (Aussprache/Tabellen/Zeichen)
│   ├── useDictionary.js           # Aggregiert Vokabeln automatisch aus allen Modulen
│   └── useLessonSession.js        # State-Machine für aktive Lektionen & Wiederholung
├── components/
│   ├── common/                    # AudioButton, ProgressBar, ConfirmModal, StateMessage
│   ├── layout/                    # BottomNav (5 konfigurierbare Tabs)
│   ├── home/                      # Tagesplan-Hero, aufklappbare Etappen, Lektionskarten
│   ├── lesson/                    # Sitzung, Feedback-Drawer, Review, Abschluss + 5 Aufgabentypen
│   ├── decks/                     # Anki-artige Karten-Decks (Nochmal / Gut / Leicht)
│   ├── reference/                 # Sprach-Guide (Phonetik, Grammatik-Tabellen oder Zeichengitter)
│   ├── dictionary/                # Durchsuchbares Lexikon mit Filter & Audio
│   └── profile/                   # Dynamische Stufen, Statistiken, Stolperstellen, Einstellungen
└── styles/
    ├── tokens.css                 # Design-Tokens (Farben, Typografie, Radien, Schatten)
    ├── base.css                   # Reset, Animationen, 3D-Flip-Karten
    └── components.css             # Modulare Komponenten-Styles

public/data/it/
├── curriculum_manifest.json       # Kursplan (4 Etappen + Specials, 27 Lektionen)
├── module_1.json … module_4.json  # Inhalte & Vokabeln pro Etappe
├── specials.json                  # Umgangssprache, Reaktionen & Kultur
├── reference.json                 # Aussprache-Regeln, Artikel, Fragewörter & Verb-Tabellen
├── decks_manifest.json            # Übersicht der Karten-Decks
└── decks/*.json                   # Alltagsverben, Sofort-Sätze, Zauberwörter, Falsche Freunde
```

---

## Neue Sprache hinzufügen (z. B. Spanisch, Französisch, Japanisch)

Dank der datengetriebenen Architektur müssen **keine UI-Komponenten** geändert werden:

1. **Sprach-Config anlegen:** Kopiere `src/config/languages/template.js` nach `src/config/languages/es.js` und passe Metadaten, TTS-Locale (`es-ES`), Tab-Labels, Level-Stufen und optional Akzentfarben (`theme`) an.
2. **Datenordner erstellen:** Lege unter `public/data/es/` die JSON-Dateien nach dem bestehenden Schema an (`curriculum_manifest.json`, Modul-Dateien, `decks_manifest.json`, `decks/*.json`, `reference.json`).
   - Tipp: `reference.json` unterstützt neben `phonetics` und `tables` auch `character_grid` (ideal für z. B. japanische Kana oder koreanisches Hangul).
3. **Registrieren & aktivieren:** Importiere die neue Config in `src/config/languages/index.js` und setze `ACTIVE_LANGUAGE_ID` in `src/config/activeLanguage.js` (oder starte mit `VITE_LANGUAGE=es npm run dev`).

---

## Lokal starten

```bash
npm install
npm run dev
```

Prüfen & Bauen:

```bash
npm run lint
npm run build
```

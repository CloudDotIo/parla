import { useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { getActiveLanguageConfig } from './config/activeLanguage.js';
import { useLanguage } from './hooks/useLanguage.js';
import { useProgress } from './hooks/useProgress.js';
import { useCurriculum } from './hooks/useCurriculum.js';
import { useDecks } from './hooks/useDecks.js';
import { useReference } from './hooks/useReference.js';
import { useDictionary } from './hooks/useDictionary.js';
import { useLessonSession } from './hooks/useLessonSession.js';
import { shuffleArray } from './utils/shuffle.js';
import { BottomNav } from './components/layout/BottomNav.jsx';
import { HomeView } from './components/home/HomeView.jsx';
import { LessonSessionView } from './components/lesson/LessonSessionView.jsx';
import { DecksView } from './components/decks/DecksView.jsx';
import { DeckSessionView } from './components/decks/DeckSessionView.jsx';
import { ReferenceView } from './components/reference/ReferenceView.jsx';
import { DictionaryView } from './components/dictionary/DictionaryView.jsx';
import { ProfileView } from './components/profile/ProfileView.jsx';

export default function App() {
  const initialLanguageId = getActiveLanguageConfig().id;
  const progress = useProgress(initialLanguageId);
  const { language, speak } = useLanguage({
    slowSpeech: progress.preferences.slowSpeech,
    darkMode: progress.preferences.darkMode,
  });

  const [activeTab, setActiveTab] = useState('home');
  const [activeDeckSession, setActiveDeckSession] = useState(null);

  const curriculum = useCurriculum(language.dataPaths.curriculumManifest);
  const decks = useDecks(language.dataPaths.decksManifest);
  const reference = useReference(language.dataPaths.reference);
  const dictionary = useDictionary(curriculum.manifest, activeTab === 'dictionary');

  const lessonSession = useLessonSession({
    defaultChoicePool: language.defaultChoicePool,
    soundEnabled: progress.preferences.soundEffects,
    speak,
    onRecordMistake: progress.recordMistakeStat,
    onCompleteLesson: progress.completeLessonProgress,
  });

  const handleStartLesson = useCallback(
    async (moduleMeta, lessonMeta) => {
      const lessonData = await curriculum.loadLessonContent(moduleMeta, lessonMeta.id);
      if (!lessonData) return;
      lessonSession.startSession(moduleMeta, lessonMeta, lessonData);
    },
    [curriculum, lessonSession]
  );

  const handleStartDeck = useCallback(
    async (deckMeta) => {
      const cards = await decks.loadDeckCards(deckMeta.file);
      if (!cards || cards.length === 0) return;
      setActiveDeckSession({
        id: deckMeta.id,
        title: deckMeta.title,
        cards: shuffleArray(cards),
      });
    },
    [decks]
  );

  const isInSession = lessonSession.phase !== 'idle' || activeDeckSession !== null;

  return (
    <div className="app-shell">
      <main className="app-main">
        {curriculum.loadingLesson && (
          <div className="loading-overlay animate-enter">
            <Loader2 size={36} className="animate-spin" />
            <span>Lade Lektion…</span>
          </div>
        )}

        {lessonSession.phase !== 'idle' ? (
          <LessonSessionView
            session={lessonSession}
            language={language}
            speak={speak}
          />
        ) : activeDeckSession ? (
          <DeckSessionView
            session={activeDeckSession}
            speak={speak}
            soundEnabled={progress.preferences.soundEffects}
            onRecordMistake={progress.recordMistakeStat}
            onCompleteDeck={progress.completeDeckProgress}
            onExit={() => setActiveDeckSession(null)}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeView
                language={language}
                manifest={curriculum.manifest}
                error={curriculum.error}
                completedLessons={progress.completedLessons}
                xp={progress.xp}
                streak={progress.streak}
                todayMinutes={progress.todayMinutes}
                loadingLesson={curriculum.loadingLesson}
                darkMode={progress.preferences.darkMode}
                onToggleDarkMode={() => progress.togglePreference('darkMode')}
                onStartLesson={handleStartLesson}
              />
            )}

            {activeTab === 'reference' && (
              <ReferenceView
                language={language}
                referenceData={reference.referenceData}
                loading={reference.loading}
                error={reference.error}
                speak={speak}
              />
            )}

            {activeTab === 'decks' && (
              <DecksView
                language={language}
                decks={decks.decks}
                loadingDecks={decks.loadingDecks}
                loadingCards={decks.loadingCards}
                error={decks.error}
                onStartDeck={handleStartDeck}
              />
            )}

            {activeTab === 'dictionary' && (
              <DictionaryView
                language={language}
                entries={dictionary.entries}
                loading={dictionary.loading}
                completedLessons={progress.completedLessons}
                speak={speak}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                language={language}
                manifest={curriculum.manifest}
                completedLessons={progress.completedLessons}
                xp={progress.xp}
                streak={progress.streak}
                topMistakes={progress.topMistakes}
                preferences={progress.preferences}
                onTogglePreference={progress.togglePreference}
                onResetProgress={progress.resetProgress}
              />
            )}
          </>
        )}
      </main>

      {!isInSession && (
        <BottomNav
          tabs={language.tabs}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />
      )}
    </div>
  );
}
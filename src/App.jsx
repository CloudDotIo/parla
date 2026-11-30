import { useState, useCallback, useEffect } from 'react';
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
import { extractSyncCodeFromHash } from './utils/syncCode.js';
import { BottomNav } from './components/layout/BottomNav.jsx';
import { HomeView } from './components/home/HomeView.jsx';
import { LessonSessionView } from './components/lesson/LessonSessionView.jsx';
import { DecksView } from './components/decks/DecksView.jsx';
import { DeckSessionView } from './components/decks/DeckSessionView.jsx';
import { ReferenceView } from './components/reference/ReferenceView.jsx';
import { DictionaryView } from './components/dictionary/DictionaryView.jsx';
import { ProfileView } from './components/profile/ProfileView.jsx';
import { SyncModal } from './components/profile/SyncModal.jsx';

export default function App() {
  const activeConfig = getActiveLanguageConfig();
  const progress = useProgress(activeConfig.id, activeConfig.ranks);
  const { language, speak } = useLanguage({
    slowSpeech: progress.preferences.slowSpeech,
    darkMode: progress.preferences.darkMode,
  });

  const [activeTab, setActiveTab] = useState('home');
  const [activeDeckSession, setActiveDeckSession] = useState(null);
  const [incomingSyncCode, setIncomingSyncCode] = useState(() => extractSyncCodeFromHash());

  useEffect(() => {
    if (incomingSyncCode && typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [incomingSyncCode]);

  const curriculum = useCurriculum(language.dataPaths.curriculumManifest);
  const decks = useDecks(language.dataPaths.decksManifest);
  const reference = useReference(language.dataPaths.reference);
  const dictionary = useDictionary(curriculum.manifest, activeTab === 'dictionary');

  const lessonSession = useLessonSession({
    defaultChoicePool: language.defaultChoicePool,
    soundEnabled: progress.preferences.soundEffects,
    speak,
    onRecordMistake: progress.recordMistakeStat,
    onResolveMistake: progress.resolveMistake,
    onCompleteLesson: progress.completeLessonProgress,
    onCompleteMistakePractice: progress.completeMistakePracticeProgress,
  });

  const handleStartLesson = useCallback(
    async (moduleMeta, lessonMeta) => {
      const lessonData = await curriculum.loadLessonContent(moduleMeta, lessonMeta.id);
      if (!lessonData) return;
      lessonSession.startSession(moduleMeta, lessonMeta, lessonData);
    },
    [curriculum, lessonSession]
  );

  const handleStartMistakePractice = useCallback(() => {
    if (progress.practiceableMistakes.length === 0) return;
    lessonSession.startMistakePractice(progress.practiceableMistakes);
  }, [progress.practiceableMistakes, lessonSession]);

  const handleStartDeck = useCallback(
    async (deckMeta) => {
      const cards = await decks.loadDeckCards(deckMeta.file);
      if (!cards || cards.length === 0) return;

      // SRS-Priorisierung: Noch nicht gemeisterte Karten (level < 2) zuerst üben
      const learning = shuffleArray(
        cards.filter((c) => (progress.deckProgress[c.id]?.level || 0) < 2)
      );
      const mastered = shuffleArray(
        cards.filter((c) => (progress.deckProgress[c.id]?.level || 0) >= 2)
      );

      setActiveDeckSession({
        id: deckMeta.id,
        title: deckMeta.title,
        cards: [...learning, ...mastered],
      });
    },
    [decks, progress.deckProgress]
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
            deckProgress={progress.deckProgress}
            speak={speak}
            soundEnabled={progress.preferences.soundEffects}
            onRateCard={progress.rateDeckCard}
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
                lessonCompletions={progress.lessonCompletions}
                levelInfo={progress.levelInfo}
                rankInfo={progress.rankInfo}
                elo={progress.elo}
                streak={progress.streak}
                streakBonus={progress.streakBonus}
                todayMinutes={progress.todayMinutes}
                dailyQuests={progress.dailyQuests}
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
                deckCardIds={decks.deckCardIds}
                deckProgress={progress.deckProgress}
                practiceableMistakeCount={progress.practiceableMistakes.length}
                loadingDecks={decks.loadingDecks}
                loadingCards={decks.loadingCards}
                error={decks.error}
                onStartDeck={handleStartDeck}
                onStartMistakePractice={handleStartMistakePractice}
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
                elo={progress.elo}
                levelInfo={progress.levelInfo}
                rankInfo={progress.rankInfo}
                streak={progress.streak}
                streakBonus={progress.streakBonus}
                topMistakes={progress.topMistakes}
                practiceableMistakeCount={progress.practiceableMistakes.length}
                preferences={progress.preferences}
                onStartMistakePractice={handleStartMistakePractice}
                onTogglePreference={progress.togglePreference}
                onResetProgress={progress.resetProgress}
                getExportSnapshot={progress.getExportSnapshot}
                onImportSnapshot={progress.importProgressSnapshot}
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

      {incomingSyncCode && (
        <SyncModal
          open
          initialCode={incomingSyncCode}
          language={language}
          getExportSnapshot={progress.getExportSnapshot}
          onImportSnapshot={progress.importProgressSnapshot}
          onClose={() => setIncomingSyncCode(null)}
        />
      )}
    </div>
  );
}
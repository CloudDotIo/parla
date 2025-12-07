import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, Trophy, Flame, ChevronRight, Check, X, Volume2, Home, Brain, 
  RefreshCw, Star, Clock, Moon, Sun, Library, Search, Lock, Type, Zap, 
  Stamp, Info, AlertCircle, Dumbbell, Sparkles, Lightbulb, Trash2, History, 
  Loader2, Grid3X3, Settings, BarChart3, RotateCcw, PartyPopper
} from 'lucide-react';

// --- PERSISTENCE HOOK (Speichert Daten im Browser) ---
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === "undefined") {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.log(error);
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.log(error);
    }
  };

  return [storedValue, setValue];
}

// --- KANA MASTER CHART ---
const KANA_ROWS = [
  { row: 'vowel', label: 'Vokale', chars: [{r:'a', h:'あ', k:'ア'}, {r:'i', h:'い', k:'イ'}, {r:'u', h:'う', k:'ウ'}, {r:'e', h:'え', k:'エ'}, {r:'o', h:'お', k:'オ'}] },
  { row: 'k', label: 'K-Reihe', chars: [{r:'ka', h:'か', k:'カ'}, {r:'ki', h:'き', k:'キ'}, {r:'ku', h:'く', k:'ク'}, {r:'ke', h:'け', k:'ケ'}, {r:'ko', h:'こ', k:'コ'}] },
  { row: 's', label: 'S-Reihe', chars: [{r:'sa', h:'さ', k:'サ'}, {r:'shi', h:'し', k:'シ'}, {r:'su', h:'す', k:'ス'}, {r:'se', h:'せ', k:'セ'}, {r:'so', h:'そ', k:'ソ'}] },
  { row: 't', label: 'T-Reihe', chars: [{r:'ta', h:'た', k:'タ'}, {r:'chi', h:'ち', k:'チ'}, {r:'tsu', h:'つ', k:'ツ'}, {r:'te', h:'て', k:'テ'}, {r:'to', h:'と', k:'ト'}] },
  { row: 'n', label: 'N-Reihe', chars: [{r:'na', h:'な', k:'ナ'}, {r:'ni', h:'に', k:'ニ'}, {r:'nu', h:'ぬ', k:'ヌ'}, {r:'ne', h:'ね', k:'ネ'}, {r:'no', h:'の', k:'ノ'}] },
  { row: 'h', label: 'H-Reihe', chars: [{r:'ha', h:'は', k:'ハ'}, {r:'hi', h:'ひ', k:'ヒ'}, {r:'fu', h:'ふ', k:'フ'}, {r:'he', h:'へ', k:'ヘ'}, {r:'ho', h:'ほ', k:'ホ'}] },
  { row: 'm', label: 'M-Reihe', chars: [{r:'ma', h:'ま', k:'マ'}, {r:'mi', h:'み', k:'ミ'}, {r:'mu', h:'む', k:'ム'}, {r:'me', h:'め', k:'メ'}, {r:'mo', h:'も', k:'モ'}] },
  { row: 'y', label: 'Y-Reihe', chars: [{r:'ya', h:'や', k:'ヤ'}, null, {r:'yu', h:'ゆ', k:'ユ'}, null, {r:'yo', h:'よ', k:'ヨ'}] },
  { row: 'r', label: 'R-Reihe', chars: [{r:'ra', h:'ら', k:'ラ'}, {r:'ri', h:'り', k:'リ'}, {r:'ru', h:'る', k:'ル'}, {r:'re', h:'れ', k:'レ'}, {r:'ro', h:'ろ', k:'ロ'}] },
  { row: 'w', label: 'W-Reihe', chars: [{r:'wa', h:'わ', k:'ワ'}, null, null, null, {r:'wo', h:'を', k:'ヲ'}] },
  { row: 'n', label: 'N', chars: [{r:'n', h:'ん', k:'ン'}, null, null, null, null] },
];

// --- Hook: Curriculum (Lektionen) ---
const useCurriculum = () => {
  const [manifest, setManifest] = useState(null);
  const [activeMonthData, setActiveMonthData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/data/curriculum_manifest.json')
      .then(res => {
        if (!res.ok) throw new Error('Manifest konnte nicht geladen werden');
        return res.json();
      })
      .then(data => setManifest(data))
      .catch(err => {
        console.error("Fehler:", err);
        setError(err.message);
      });
  }, []);

  const loadLessonContent = async (monthId, lessonId) => {
    if (activeMonthData && activeMonthData.monthId === monthId) {
      return activeMonthData.lessons[lessonId];
    }
    setLoading(true);
    try {
      const response = await fetch(`/data/${monthId}.json`);
      if (!response.ok) throw new Error(`Daten für ${monthId} nicht gefunden`);
      const data = await response.json();
      setActiveMonthData(data);
      setLoading(false);
      return data.lessons[lessonId];
    } catch (error) {
      console.error("Ladefehler:", error);
      setLoading(false);
      return null;
    }
  };

  return { manifest, loadLessonContent, loading, error };
};

// --- Hook: Kanji Decks (Dynamisch laden) ---
const useKanji = () => {
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1. Liste der Decks laden
  useEffect(() => {
    fetch('/data/kanji_manifest.json')
      .then(res => {
        if (!res.ok) throw new Error('Kanji Manifest nicht gefunden');
        return res.json();
      })
      .then(data => setDecks(data))
      .catch(err => {
        console.error("Fehler:", err);
        setError(err.message);
      });
  }, []);

  // 2. Einzelnes Deck laden
  const loadDeckContent = async (filename) => {
    setLoading(true);
    try {
      const res = await fetch(filename);
      if (!res.ok) throw new Error('Deck Datei nicht gefunden');
      const data = await res.json();
      setLoading(false);
      return data.cards;
    } catch (err) {
      console.error("Deck Ladefehler:", err);
      setLoading(false);
      return null;
    }
  };

  return { decks, loadDeckContent, loading, error };
};

[cite_start]// --- AUDIO FUNKTION (iOS OPTIMIERT) --- [cite: 61-62]
const speak = (text) => {
  if (!window.speechSynthesis) return;

  // 1. WICHTIG für iOS: Laufende Sprache abbrechen
  // iOS hängt sich sonst auf, wenn man schnell hintereinander klickt.
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = 0.9; 
  utterance.volume = 1; // Lautstärke explizit auf Max setzen

  // 2. iOS Voice-Fix: Versuche explizit eine japanische Stimme zu laden
  // Manchmal nimmt iOS sonst eine Standard-Stimme, die kein Japanisch kann.
  const voices = window.speechSynthesis.getVoices();
  const japanVoice = voices.find(v => v.lang === 'ja-JP' || v.name.includes('Kyoko') || v.name.includes('Otoya'));
  
  if (japanVoice) {
    utterance.voice = japanVoice;
  }

  window.speechSynthesis.speak(utterance);
};

// --- Main App ---

export default function JapaneseApp() {
  // Hooks initialisieren
  const { manifest, loadLessonContent, loading: contentLoading, error: manifestError } = useCurriculum();
  const { decks: kanjiDecks, loadDeckContent, loading: kanjiLoading } = useKanji();
  
  const [activeTab, setActiveTab] = useState('home');
  
  // --- PERSISTENT STATE ---
  const [completedLessons, setCompletedLessons] = useLocalStorage('jap_completed_lessons', []);
  const [xp, setXP] = useLocalStorage('jap_xp', 0);
  const [streak, setStreak] = useLocalStorage('jap_streak', 1);
  const [mistakeStats, setMistakeStats] = useLocalStorage('jap_mistake_stats', {});
  // -------------------------

  const [currentLesson, setCurrentLesson] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingLesson, setLoadingLesson] = useState(false);

  // Data Loading States (Dictionary & Kana)
  const [dictionary, setDictionary] = useState([]); 
  const [dictLoading, setDictLoading] = useState(false); 
  const [unlockedKana, setUnlockedKana] = useState([]);

  // MISTAKE SYSTEM STATE
  const [mistakes, setMistakes] = useState([]);
  const [isReviewingMistakes, setIsReviewingMistakes] = useState(false);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [showReviewIntro, setShowReviewIntro] = useState(false); 
  
  // Lesson State
  const [lessonIndex, setLessonIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState([]);
  const [feedback, setFeedback] = useState(null); 
  const [isFlipped, setIsFlipped] = useState(false); 
  
  // Kanji Practice State
  const [kanjiSession, setKanjiSession] = useState(null);
  const [currentKanjiIndex, setCurrentKanjiIndex] = useState(0);
  const [isKanjiFlipped, setIsKanjiFlipped] = useState(false);

  // --- DATEN LADE-LOGIK (Wörterbuch & Kana) ---
  useEffect(() => {
    const fetchData = async () => {
      // Wir laden Daten, wenn wir im Dictionary ODER im Kana Tab sind
      if ((activeTab !== 'dictionary' && activeTab !== 'kana_table') || !manifest) return;
      if (dictionary.length > 0 && unlockedKana.length > 0) return;

      setDictLoading(true);
      let allVocab = [];
      let newUnlockedKana = [];
      
      for (const month of manifest.months) {
        try {
          const res = await fetch(month.contentFile || `/data/${month.id}.json`);
          const data = await res.json();
          
          if (data.lessons) {
            Object.entries(data.lessons).forEach(([lessonId, lesson]) => {
              // 1. Vokabeln sammeln
              if (lesson.vocabulary && Array.isArray(lesson.vocabulary)) {
                const vocabWithSource = lesson.vocabulary.map(v => ({ ...v, lessonId }));
                allVocab = [...allVocab, ...vocabWithSource];
              }
              // 2. Kana sammeln
              if (completedLessons.includes(lessonId) && lesson.characters) {
                 const chars = lesson.characters.map(c => c.jp);
                 newUnlockedKana = [...newUnlockedKana, ...chars];
              }
            });
          }
        } catch (err) {
          console.error("Fehler beim Laden:", err);
        }
      }
      
      const uniqueVocab = Array.from(new Map(allVocab.map(item => [item.jp, item])).values());
      setDictionary(uniqueVocab);
      setUnlockedKana([...new Set(newUnlockedKana)]);
      setDictLoading(false);
    };

    fetchData();
  }, [activeTab, manifest, completedLessons]);

  // --- MISTAKE LOGIC ---
  const addMistake = (type, data) => {
      const id = data.id || data.kanji || data.romaji; 
      setMistakeStats(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

      const exists = mistakes.some(m => (m.data.id === id) || (m.data.kanji === id));
      if (!exists) setMistakes(prev => [...prev, { type, data, timestamp: Date.now() }]);
  };

  const removeMistake = (data) => {
      setMistakes(prev => prev.filter(m => m.data !== data));
  };

  const setupReviewPhase = () => {
      const shuffled = [...mistakes].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, 10);
      const queue = selected.map(m => ({ ...m.data, _mistakeType: m.type }));
      setReviewQueue(queue);
      setShowReviewIntro(true); 
  };

  const startReviewSession = () => {
      setShowReviewIntro(false);
      setIsReviewingMistakes(true);
      setLessonIndex(0);
      setUserAnswer([]);
      setFeedback(null);
      setIsFlipped(false);
  };

  // --- ACCOUNT RESET ---
  const handleResetProgress = () => {
      if (window.confirm("Bist du sicher? Dein gesamter Fortschritt (XP, Lektionen, Fehler) wird unwiderruflich gelöscht.")) {
          setCompletedLessons([]);
          setXP(0);
          setStreak(1);
          setMistakeStats({});
          setMistakes([]);
          alert("Alles auf Anfang! Viel Erfolg beim Neustart.");
      }
  };

  // --- Logic ---
  const currentTask = useMemo(() => {
    if (!currentLesson && !isReviewingMistakes) return null;
    const sourceArray = isReviewingMistakes ? reviewQueue : currentLesson?.content;
    return sourceArray ? sourceArray[lessonIndex] : null;
  }, [currentLesson, isReviewingMistakes, reviewQueue, lessonIndex]);

  const shuffledOptions = useMemo(() => {
    if (!currentTask || !currentTask.blocks) return [];
    const shuffled = [...currentTask.blocks];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }, [currentTask]);

  const startLesson = async (monthId, lessonMeta) => {
    setLoadingLesson(true);
    const lessonData = await loadLessonContent(monthId, lessonMeta.id);
    setLoadingLesson(false);

    if (!lessonData) {
        alert("Fehler beim Laden der Lektion.");
        return;
    }

    const fullLesson = { ...lessonMeta, ...lessonData };

    // Smart Shuffle logic
    const smartShuffle = (array) => {
      const shuffle = (arr) => {
          const newArr = [...arr];
          for (let i = newArr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
          }
          return newArr;
      };
      const groups = {};
      array.forEach(item => {
        const diff = item.difficulty || 3;
        if (!groups[diff]) groups[diff] = [];
        groups[diff].push(item);
      });
      const sortedLevels = Object.keys(groups).sort((a, b) => a - b);
      let result = [];
      sortedLevels.forEach(level => {
        result = [...result, ...shuffle(groups[level])];
      });
      return result;
    };

    let processedContent = [];
    let practiceBlock = [];

    if (fullLesson.content) {
        fullLesson.content.forEach(item => {
        if (item.type === 'theory' || item.type === 'boss') {
            if (practiceBlock.length > 0) {
            processedContent = [...processedContent, ...smartShuffle(practiceBlock)];
            practiceBlock = [];
            }
            processedContent.push(item);
        } else {
            practiceBlock.push(item);
        }
        });

        if (practiceBlock.length > 0) {
        processedContent = [...processedContent, ...smartShuffle(practiceBlock)];
        }
    }

    setCurrentLesson({ ...fullLesson, content: processedContent });
    setLessonIndex(0);
    setUserAnswer([]);
    setFeedback(null);
    setIsFlipped(false);
    setIsReviewingMistakes(false);
    setReviewQueue([]);
    setShowReviewIntro(false);
  };

  const exitLesson = () => {
    setCurrentLesson(null);
    setIsReviewingMistakes(false);
    setReviewQueue([]);
    setShowReviewIntro(false);
    setLessonIndex(0);
    setFeedback(null);
  };

  const completeLesson = () => {
    if (currentLesson && !completedLessons.includes(currentLesson.id)) {
      setCompletedLessons([...completedLessons, currentLesson.id]);
      setXP(xp + 150 + (isReviewingMistakes ? 50 : 0)); 
    }
    exitLesson();
  };

  const handleKanaChoice = (choice) => {
    if (!currentTask) return;
    const correct = choice === currentTask.romaji;
    if (correct) {
      setFeedback('correct');
      speak(currentTask.char);
      if (isReviewingMistakes) removeMistake(currentTask);
    } else {
      setFeedback('incorrect');
      if (!isReviewingMistakes) addMistake('kana', currentTask); 
    }
  };

  const handleBlockClick = (block) => {
    if (feedback) return;
    setUserAnswer([...userAnswer, block]);
    speak(block);
  };

  const removeBlock = (index) => {
    if (feedback) return;
    const newAns = [...userAnswer];
    newAns.splice(index, 1);
    setUserAnswer(newAns);
  };

  const checkSentence = () => {
    if (!currentTask) return;
    const isCorrect = JSON.stringify(userAnswer) === JSON.stringify(currentTask.solution);
    if (isCorrect) {
      setFeedback('correct');
      speak(currentTask.japanese);
      if (isReviewingMistakes) removeMistake(currentTask);
    } else {
      setFeedback('incorrect');
      if (!isReviewingMistakes) addMistake('sentence', currentTask);
    }
  };

  const nextTask = () => {
    const sourceArray = isReviewingMistakes ? reviewQueue : currentLesson.content;
    if (lessonIndex < sourceArray.length - 1) {
      setLessonIndex(lessonIndex + 1);
      setUserAnswer([]);
      setFeedback(null);
      setIsFlipped(false);
    } else {
      if (isReviewingMistakes) {
          completeLesson();
      } else {
          if (mistakes.length > 0) {
              setupReviewPhase();
          } else {
              completeLesson();
          }
      }
    }
  };

  // --- KANJI LOGIC ---
  const startKanjiSession = async (deckMeta) => {
      const cards = await loadDeckContent(deckMeta.file);
      if (cards) {
          const shuffledQueue = [...cards].sort(() => 0.5 - Math.random());
          setKanjiSession({ deckId: deckMeta.id, title: deckMeta.title, queue: shuffledQueue });
          setCurrentKanjiIndex(0);
          setIsKanjiFlipped(false);
      }
  };

  const handleKanjiResponse = (difficulty) => {
      setIsKanjiFlipped(false);
      setTimeout(() => {
          const currentCard = kanjiSession.queue[currentKanjiIndex];
          let newQueue = [...kanjiSession.queue];
          if (difficulty === 'again') {
              newQueue.push(currentCard); 
              addMistake('kanji', currentCard);
          }
          if (currentKanjiIndex < newQueue.length - 1) {
              setKanjiSession({ ...kanjiSession, queue: newQueue });
              setCurrentKanjiIndex(currentKanjiIndex + 1);
          } else {
              setKanjiSession(null);
              setXP(xp + 100);
          }
      }, 300);
  };

  // --- Render Components ---

  const renderHome = () => {
    if (manifestError) return (
      <div className="flex flex-col h-full items-center justify-center text-red-400 gap-4 p-6 text-center">
          <AlertCircle size={48} />
          <p className="font-bold">Fehler beim Laden.</p>
          <p className="text-sm text-slate-500">Stelle sicher, dass 'curriculum_manifest.json' im Ordner 'public/data' liegt.</p>
      </div>
    );

    if (!manifest) return (
        <div className="flex flex-col h-full items-center justify-center text-slate-500 gap-4">
            <Loader2 className="animate-spin text-rose-500" size={48} />
            <p className="text-sm font-bold">Lade Kursplan...</p>
        </div>
    );

    return (
        <div className="space-y-6 pb-24 animate-fade-in overflow-y-auto h-full no-scrollbar">
            {/* Header Stats */}
            <div className="bg-gradient-to-br from-rose-600 via-rose-500 to-orange-500 p-6 rounded-3xl text-white shadow-lg shadow-rose-900/50 border border-white/10 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                <Brain size={120} />
                </div>
                <h2 className="text-2xl font-bold mb-1 relative z-10">Dein 30-Min Plan</h2>
                <p className="opacity-90 relative z-10">Konsistenz schlägt Intensität.</p>
                <div className="mt-6 flex gap-4 relative z-10">
                <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl p-3 flex-1 flex items-center gap-3 border border-white/10">
                    <div className="bg-white/10 p-2 rounded-xl"><Clock className="text-white" size={18} /></div>
                    <div><div className="text-[10px] uppercase tracking-wider opacity-75 font-bold">Heute</div><div className="font-bold text-sm">0 / 30 Min</div></div>
                </div>
                <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl p-3 flex-1 flex items-center gap-3 border border-white/10">
                    <div className="bg-orange-500/20 p-2 rounded-xl"><Flame className="text-orange-400" size={18} fill="currentColor" /></div>
                    <div><div className="text-[10px] uppercase tracking-wider opacity-75 font-bold">Streak</div><div className="font-bold text-sm">{streak} Tage</div></div>
                </div>
                </div>
            </div>

            {/* Dynamic Months from Manifest */}
            {manifest.months.map((month) => (
                <div key={month.id} className="space-y-4">
                    <h3 className="font-bold text-slate-400 text-sm uppercase tracking-wider px-2 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"></span>
                        {month.title}
                    </h3>
                    {month.lessons.map((lesson, idx) => {
                        const isCompleted = completedLessons.includes(lesson.id);
                        const isLocked = false; 
                        const isPreview = lesson.id === 'day_30';

                        return (
                            <button
                            key={lesson.id}
                            onClick={() => !isLocked && startLesson(month.id, lesson)}
                            disabled={isLocked || loadingLesson}
                            className={`w-full text-left group relative overflow-hidden rounded-2xl border transition-all duration-300
                                ${isLocked 
                                    ? 'border-slate-800 bg-slate-900/50 opacity-40 cursor-not-allowed' 
                                : isCompleted 
                                    ? 'border-green-500/30 bg-green-500/10 hover:bg-green-500/20' 
                                    : isPreview
                                        ? 'border-yellow-500/30 bg-yellow-500/5 hover:border-yellow-500/50'
                                    : 'border-slate-700 bg-slate-800 hover:border-rose-500/50 hover:bg-slate-750 hover:translate-x-1'
                                }
                            `}
                            >
                            <div className="p-4 flex items-center justify-between relative z-10">
                                <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold shadow-lg shrink-0 transition-colors
                                    ${isCompleted 
                                        ? 'bg-green-500 text-slate-900' 
                                        : isLocked 
                                            ? 'bg-slate-800 text-slate-600'
                                            : isPreview
                                                ? 'bg-yellow-500/20 text-yellow-500' 
                                                : 'bg-slate-700 text-rose-400 group-hover:bg-rose-500 group-hover:text-white group-hover:shadow-[0_0_15px_rgba(244,63,94,0.4)]'
                                    }
                                `}>
                                    {isCompleted ? <Check size={20} strokeWidth={3} /> : isPreview ? <Zap size={20} fill="currentColor" /> : idx + 1}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                    <h4 className={`font-bold ${isLocked ? 'text-slate-500' : 'text-slate-200 group-hover:text-white'}`}>{lesson.title}</h4>
                                    {!isLocked && <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-md ${isPreview ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500' : 'bg-slate-700 border-slate-600 text-slate-300'}`}>{lesson.time}</span>}
                                    </div>
                                    <p className="text-xs text-slate-400 line-clamp-1 group-hover:text-slate-300">{lesson.description}</p>
                                </div>
                                </div>
                                {!isLocked && (
                                <div className="text-slate-600 group-hover:text-rose-500 group-hover:translate-x-1 transition-all">
                                    {isCompleted ? <RefreshCw size={18} /> : <ChevronRight size={20} />}
                                </div>
                                )}
                            </div>
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>
    );
  };

  const renderActiveLesson = () => {
    // REVIEW INTRO
    if (showReviewIntro) {
        return (
            <div className="flex flex-col h-full items-center justify-center p-6 text-center animate-fade-in">
                <div className="mb-6 relative">
                    <div className="absolute inset-0 bg-red-500 blur-2xl opacity-20 rounded-full animate-pulse"></div>
                    <Dumbbell className="text-red-500 relative z-10" size={80} />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Kurz durchatmen!</h2>
                <p className="text-slate-400 mb-8 max-w-xs">
                    Du hast die Lektion gemeistert, aber <span className="text-red-400 font-bold">{reviewQueue.length} kleine Fehler</span> gemacht.
                    <br/><br/>
                    Lass uns die Schwachstellen sofort ausbügeln, damit sie gar nicht erst hängen bleiben.
                </p>
                <div className="w-full max-w-xs space-y-3">
                    <button 
                        onClick={startReviewSession}
                        className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-lg shadow-red-900/30 active:scale-95 transition-all"
                    >
                        Fehler wiederholen
                    </button>
                    <button 
                        onClick={() => completeLesson()}
                        className="w-full py-3 text-slate-500 text-sm font-medium hover:text-slate-300"
                    >
                        Überspringen (Nicht empfohlen)
                    </button>
                </div>
            </div>
        )
    }

    if (!currentTask) return null;

    const sourceArray = isReviewingMistakes ? reviewQueue : currentLesson.content;
    const task = currentTask;
    const taskType = task._mistakeType || task.type || (task.question ? 'sentence' : task.front ? 'flashcard' : task.kanji ? 'kanji' : 'kana');
    const progress = ((lessonIndex) / sourceArray.length) * 100;
    
    // Stats for current task
    const taskId = task.id || task.kanji || task.romaji;
    const errorCount = mistakeStats[taskId] || 0;

    // --- THEORY CARD ---
    if (taskType === 'theory') {
        return (
            <div className="flex flex-col h-full animate-fade-in">
                <div className="flex items-center gap-4 mb-6 pt-2">
                    <button onClick={exitLesson} className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"><X size={24} /></button>
                    <div className="flex-1"><div className="w-full bg-slate-800 rounded-full h-2"><div className="bg-rose-500 h-2 rounded-full" style={{ width: `${progress}%` }}></div></div></div>
                </div>
                <div className="flex-1 flex flex-col justify-center items-center pb-20 overflow-y-auto">
                    <div className="w-full max-w-md bg-slate-800 p-8 rounded-3xl border border-slate-700 shadow-xl">
                        <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-6 text-blue-400"><Lightbulb size={32} /></div>
                        <h2 className="text-2xl font-bold text-white mb-6">{task.title}</h2>
                        <div className="space-y-4">
                            {task.text.map((txt, i) => (
                                <p key={i} className="text-slate-300 leading-relaxed text-lg">{txt}</p>
                            ))}
                        </div>
                        
                        {currentLesson.characters && currentLesson.characters.length > 0 && (
                            <div className="mt-8">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Neue Zeichen</h3>
                                <div className="grid grid-cols-5 gap-2">
                                    {currentLesson.characters.map((char, idx) => (
                                        <div key={idx} className="bg-slate-900/50 p-2 rounded-xl text-center border border-slate-700/50 flex flex-col items-center justify-center aspect-square">
                                            <div className="text-xl font-black text-white">{char.jp}</div>
                                            <div className="text-[10px] text-slate-400 font-bold uppercase">{char.romaji}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <div className="fixed bottom-0 left-0 right-0 p-6 bg-slate-900/90 border-t border-slate-800">
                    <div className="max-w-md mx-auto">
                        <button onClick={nextTask} className="w-full py-4 rounded-xl bg-blue-600 text-white font-bold shadow-lg hover:bg-blue-500 active:scale-95 transition-all">Verstanden</button>
                    </div>
                </div>
            </div>
        )
    }

    // --- KANJI REVIEW MODE ---
    if (taskType === 'kanji') {
        return (
            <div className="flex flex-col h-full animate-fade-in">
                <div className="flex items-center gap-4 mb-6 pt-2">
                    <button onClick={exitLesson} className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"><X size={24} /></button>
                    <div className="flex-1 text-center font-bold text-red-400 text-sm tracking-widest uppercase">FEHLER WIEDERHOLUNG</div>
                </div>
                
                <div className="flex-1 flex flex-col items-center justify-center relative pb-32">
                    {/* Error Stats Badge */}
                    <div className="absolute top-0 right-4 bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-xs font-bold text-slate-400 flex items-center gap-2 z-10">
                        <History size={12} />
                        <span>{errorCount}x falsch</span>
                    </div>

                    <div onClick={() => setIsKanjiFlipped(!isKanjiFlipped)} className="cursor-pointer perspective-1000 w-full max-w-sm h-96 relative group">
                        <div className={`w-full h-full absolute transition-all duration-500 preserve-3d rounded-3xl shadow-2xl border border-red-900 bg-slate-800 flex flex-col items-center justify-center p-6 ${isKanjiFlipped ? 'rotate-y-180' : ''}`}>
                            <div className="absolute backface-hidden flex flex-col items-center justify-center w-full h-full">
                                <span className="text-8xl font-black text-white mb-6">{task.kanji}</span>
                                <p className="text-red-400 text-xs font-bold uppercase tracking-widest border border-red-500/30 px-3 py-1 rounded-full bg-red-500/10">Wiederholung</p>
                            </div>
                            <div className="absolute w-full h-full backface-hidden rotate-y-180 flex flex-col items-center justify-center bg-slate-800 rounded-3xl border border-red-500/30 p-6 text-center">
                                <h3 className="text-3xl font-bold text-white mb-1">{task.meaning}</h3>
                                <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-left w-full max-w-[240px] mb-6 mt-6">
                                    <div className="text-xs text-slate-500 uppercase tracking-widest">Onyomi</div>
                                    <div className="text-sm font-bold text-blue-300">{task.onyomi}</div>
                                    <div className="text-xs text-slate-500 uppercase tracking-widest">Kunyomi</div>
                                    <div className="text-sm font-bold text-rose-300">{task.kunyomi}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {isKanjiFlipped ? (
                    <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-900/90 border-t border-slate-800 animate-fade-in z-20 text-center space-y-3">
                        <button onClick={() => { removeMistake(task); nextTask(); }} className="w-full max-w-md py-4 rounded-xl bg-green-600 text-white font-bold shadow-lg active:scale-95 transition-all">Gemerkt (Löschen)</button>
                        <button onClick={() => { removeMistake(task); nextTask(); }} className="w-full max-w-md py-3 rounded-xl border border-slate-700 text-slate-400 font-bold flex items-center justify-center gap-2 hover:bg-slate-800 active:scale-95 transition-all">
                            <Trash2 size={16} /> Kenne ich schon (Entfernen)
                        </button>
                    </div>
                ) : (
                    // Manual Remove Button (Visible before flip)
                    <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-900/90 border-t border-slate-800 animate-fade-in z-20 text-center">
                         <button onClick={() => { removeMistake(task); nextTask(); }} className="w-full max-w-md py-3 rounded-xl border border-slate-700 text-slate-400 font-bold flex items-center justify-center gap-2 hover:bg-slate-800 active:scale-95 transition-all">
                            <Trash2 size={16} /> Kenne ich schon (Entfernen)
                        </button>
                    </div>
                )}
            </div>
        )
    }

    // --- STANDARD RENDERERS ---
    return (
      <div className="flex flex-col h-full">
        {/* Lesson Header */}
        <div className="flex items-center gap-4 mb-6 pt-2">
          <button onClick={exitLesson} className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors">
            <X size={24} />
          </button>
          <div className="flex-1">
             <div className="w-full bg-slate-800 rounded-full h-2">
              <div 
                className={`${isReviewingMistakes ? 'bg-red-500 shadow-red-500/50' : 'bg-rose-500 shadow-rose-500/50'} h-2 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(0,0,0,0)]`} 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Lesson Content Area */}
        <div className="flex-1 flex flex-col justify-center items-center relative overflow-y-auto pb-32 no-scrollbar">
          
          {isReviewingMistakes && (
             <div className="absolute top-0 right-4 bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-xs font-bold text-slate-400 flex items-center gap-2 z-10 mb-4">
                <History size={12} />
                <span>{errorCount}x falsch</span>
            </div>
          )}

          {/* KANA TYPE LESSON */}
          {(taskType === 'kana' || taskType === 'choice') && (
            <div className="text-center w-full max-w-sm animate-fade-in">
              <div className="text-slate-400 mb-6 text-xs font-bold tracking-[0.2em] uppercase">Wie liest man das?</div>
              <div className="bg-slate-800 rounded-3xl border border-slate-700 p-12 mb-12 shadow-2xl relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="text-8xl font-black text-white relative z-10">{task.char}</span>
                {task.hint && <div className="absolute bottom-4 left-0 right-0 text-slate-500 text-sm font-bold">{task.hint}</div>}
              </div>
              
              <div className="grid grid-cols-2 gap-4 w-full">
                {(() => {
                    const pool = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko', 'sa', 'shi', 'su', 'se', 'so', 'ta', 'chi', 'tsu', 'te', 'to', 'na', 'ni', 'nu', 'ne', 'no', 'hallo', 'rot', 'blau', 'sushi', 'kamera'];
                    const wrong = pool.filter(p => p !== task.romaji).sort(() => 0.5 - Math.random()).slice(0, 3);
                    const choices = [...wrong, task.romaji].sort(() => 0.5 - Math.random());
                    
                    return choices.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handleKanaChoice(opt)}
                        disabled={feedback !== null}
                        className={`p-6 rounded-2xl text-2xl font-bold border-b-4 transition-all active:border-b-0 active:translate-y-1 overflow-hidden text-ellipsis whitespace-nowrap
                          ${feedback === 'correct' && opt === task.romaji 
                            ? 'bg-green-500 border-green-700 text-white shadow-[0_0_20px_rgba(34,197,94,0.4)]'
                            : feedback === 'incorrect' && opt !== task.romaji
                              ? 'bg-slate-800 border-slate-700 text-slate-600 opacity-50'
                              : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:border-slate-600'
                          }
                        `}
                      >
                        {opt}
                      </button>
                    ));
                })()}
              </div>
            </div>
          )}

          {/* FLASHCARD TYPE LESSON */}
          {taskType === 'flashcard' && (
            <div className="w-full max-w-sm animate-fade-in">
              <div 
                onClick={() => setIsFlipped(!isFlipped)}
                className="cursor-pointer perspective-1000 w-full h-96 relative group"
              >
                <div className={`w-full h-full absolute transition-all duration-500 preserve-3d rounded-3xl shadow-2xl border border-slate-700 bg-slate-800 flex flex-col items-center justify-center p-6 ${isFlipped ? 'rotate-y-180' : ''}`}>
                  {/* Front */}
                  <div className="absolute backface-hidden flex flex-col items-center gap-6 w-full h-full justify-center">
                    <span className="text-7xl font-black text-white">{task.front}</span>
                    <p className="text-rose-400 text-xs font-bold uppercase tracking-widest border border-rose-500/30 px-3 py-1 rounded-full bg-rose-500/10">Tap to flip</p>
                  </div>
                  
                  {/* Back */}
                  <div className="absolute w-full h-full backface-hidden rotate-y-180 flex flex-col items-center justify-center bg-slate-800 rounded-3xl border border-rose-500/30">
                     <div className="absolute inset-0 bg-rose-500/5 rounded-3xl pointer-events-none" />
                     <span className="text-5xl font-black text-rose-400 mb-4">{task.reading}</span>
                     <span className="text-xl font-medium text-slate-300">{task.back}</span>
                     <button 
                        onClick={(e) => { e.stopPropagation(); speak(task.reading); }} 
                        className="mt-8 p-4 bg-slate-700 rounded-full text-rose-400 hover:bg-rose-500 hover:text-white transition-all shadow-lg hover:shadow-rose-500/40"
                     >
                       <Volume2 size={28} />
                     </button>
                  </div>
                </div>
              </div>
              
              <div className="mt-12 flex gap-4">
                <button onClick={nextTask} className="flex-1 py-4 bg-green-500 text-slate-900 font-bold rounded-2xl shadow-[0_0_15px_rgba(34,197,94,0.3)] hover:bg-green-400 active:scale-95 transition-all">
                  Ich wusste es
                </button>
                 <button onClick={nextTask} className="flex-1 py-4 bg-slate-700 text-slate-300 font-bold rounded-2xl hover:bg-slate-600 active:scale-95 transition-all">
                  Noch mal
                </button>
              </div>
            </div>
          )}

          {/* SENTENCE / BOSS TYPE LESSON */}
          {(taskType === 'sentence' || taskType === 'boss') && (
            <div className="w-full max-w-md animate-fade-in">
               <div className="mb-10 text-center">
                 <h3 className="text-slate-400 font-bold mb-3 text-xs uppercase tracking-widest">Übersetze diesen Satz</h3>
                 <p className="text-2xl text-white font-medium leading-relaxed">{task.question}</p>
               </div>

               {/* Answer Area */}
               <div className="min-h-[100px] bg-slate-800/50 rounded-2xl border border-slate-700 mb-8 flex flex-wrap gap-2 items-center justify-center p-4 content-center">
                 {userAnswer.map((block, idx) => (
                   <button 
                    key={idx} 
                    onClick={() => removeBlock(idx)}
                    className="bg-slate-700 border-b-2 border-slate-600 text-white px-3 py-1.5 rounded-xl font-bold shadow-md text-base animate-pop-in hover:bg-rose-500 hover:border-rose-700 transition-colors whitespace-nowrap"
                   >
                     {block}
                   </button>
                 ))}
                 {userAnswer.length === 0 && <span className="text-slate-600 italic text-sm">Tippe auf die Wörter unten...</span>}
               </div>

               {/* Word Bank */}
               <div className="flex flex-wrap gap-3 justify-center">
                 {shuffledOptions.map((block, idx) => {
                   return (
                    <button
                      key={idx}
                      onClick={() => handleBlockClick(block)}
                      className="bg-slate-800 border-b-4 border-slate-900 active:border-b-0 active:translate-y-1 text-slate-200 px-4 py-2 rounded-xl font-bold text-base hover:bg-slate-700 hover:text-white hover:border-slate-800 transition-all shadow-lg whitespace-nowrap"
                    >
                      {block}
                    </button>
                   )
                 })}
               </div>
            </div>
          )}
        </div>

        {/* Feedback / Control Footer */}
        <div className={`fixed bottom-0 left-0 right-0 p-6 border-t border-slate-800 z-20 transition-transform duration-300 backdrop-blur-xl
          ${feedback ? 'translate-y-0' : 'translate-y-full'} 
          ${feedback === 'correct' ? 'bg-green-900/90 border-t-green-800' : 'bg-red-900/90 border-t-red-800'}
        `}>
          <div className="max-w-md mx-auto flex justify-between items-center">
             <div className="flex items-center gap-4">
               <div className={`w-12 h-12 rounded-full flex items-center justify-center ${feedback === 'correct' ? 'bg-green-500 text-slate-900' : 'bg-white text-red-500'} shadow-lg`}>
                 {feedback === 'correct' ? <Check size={28} strokeWidth={3} /> : <X size={28} strokeWidth={3} />}
               </div>
               <div>
                 <div className={`font-bold text-lg ${feedback === 'correct' ? 'text-green-400' : 'text-white'}`}>
                   {feedback === 'correct' ? 'Ausgezeichnet!' : 'Nicht ganz...'}
                 </div>
                 {feedback === 'incorrect' && taskType !== 'kana' && taskType !== 'choice' && (
                    <div className="text-red-200 text-sm mt-1 font-mono bg-red-950/50 px-2 py-1 rounded inline-block">Lösung: {task.japanese}</div>
                 )}
               </div>
             </div>
             <div className="flex gap-2">
                {/* Manual Remove Button in Feedback Mode (for accidental errors) */}
                {isReviewingMistakes && feedback === 'correct' && (
                    <button onClick={() => { removeMistake(task); nextTask(); }} className="px-4 py-3 rounded-xl bg-slate-700 text-slate-300 font-bold hover:bg-slate-600 transition-colors">
                        <Trash2 size={20} />
                    </button>
                )}
                <button 
                onClick={nextTask}
                className={`px-8 py-3 rounded-xl font-bold text-slate-900 shadow-lg transition-transform active:scale-95 ${feedback === 'correct' ? 'bg-white hover:bg-green-50' : 'bg-white hover:bg-red-50'}`}
                >
                Weiter
                </button>
             </div>
          </div>
        </div>
        
        {/* Default Check Button (When no feedback shown) */}
        {!feedback && taskType !== 'flashcard' && taskType !== 'kana' && taskType !== 'choice' && taskType !== 'kanji' && taskType !== 'theory' && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-900/80 backdrop-blur-md border-t border-slate-800">
             <div className="max-w-md mx-auto space-y-3">
               <button 
                 onClick={checkSentence}
                 disabled={userAnswer.length === 0}
                 className={`w-full py-4 rounded-2xl font-bold text-lg transition-all shadow-lg
                   ${userAnswer.length > 0 
                     ? 'bg-rose-500 text-white shadow-rose-500/30 active:scale-95 hover:bg-rose-400' 
                     : 'bg-slate-800 text-slate-600 cursor-not-allowed'}
                 `}
               >
                 Überprüfen
               </button>
             </div>
           </div>
        )}
      </div>
    );
  };

  const renderKanjiPractice = () => {
    // View 1: Deck Selection
    if (!kanjiSession) {
      return (
        <div className="space-y-6 pb-24 animate-fade-in">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-500 p-6 rounded-3xl border border-slate-700 shadow-lg relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none"><Stamp size={120} /></div>
             <h2 className="text-2xl font-bold mb-1 text-white relative z-10">Kanji Decks</h2>
             <p className="text-blue-100 text-sm relative z-10">Wähle ein Deck und übe im Anki-Style.</p>
          </div>

          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
             <div className="flex items-start gap-3">
               <div className="bg-blue-500/20 p-2 rounded-full text-blue-400 mt-1"><Info size={18} /></div>
               <div>
                 <h4 className="font-bold text-white text-sm mb-1">Onyomi vs. Kunyomi?</h4>
                 <div className="space-y-2 text-xs text-slate-400">
                   <p><span className="text-blue-400 font-bold">Onyomi (Klang):</span> Chinesischer Ursprung. Meist genutzt in Kombinationen (z.B. <span className="text-white">電</span>車 - <span className="text-white">Den</span>sha).</p>
                   <p><span className="text-rose-400 font-bold">Kunyomi (Begriff):</span> Japanischer Ursprung. Meist genutzt wenn das Kanji alleine steht (z.B. <span className="text-white">車</span> - <span className="text-white">Kuruma</span>).</p>
                 </div>
               </div>
             </div>
          </div>

          {/* DECK LISTE (Dynamisch) */}
          <div className="space-y-3">
            {kanjiDecks.map((deck) => (
              <button 
                key={deck.id}
                onClick={() => startKanjiSession(deck)}
                disabled={kanjiLoading}
                className="w-full bg-slate-800 p-5 rounded-2xl border border-slate-700 text-left hover:bg-slate-750 hover:border-blue-500/50 transition-all group shadow-sm active:scale-[0.98] relative"
              >
                {kanjiLoading && <div className="absolute top-2 right-2"><Loader2 className="animate-spin text-slate-500" size={16}/></div>}
                
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-bold text-lg text-white group-hover:text-blue-400 transition-colors">{deck.title}</h3>
                  <div className="bg-slate-900 px-3 py-1 rounded-full text-xs font-bold text-slate-400">{deck.cardCount} Karten</div>
                </div>
                <p className="text-sm text-slate-400">{deck.description}</p>
              </button>
            ))}
            {kanjiDecks.length === 0 && <div className="text-center text-slate-500 py-10">Lade Decks...</div>}
          </div>
        </div>
      );
    }

    // View 2: Active Session
    const currentCard = kanjiSession.queue[currentKanjiIndex];
    const progress = ((currentKanjiIndex) / kanjiSession.queue.length) * 100;

    return (
      <div className="flex flex-col h-full animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6 pt-2">
          <button onClick={() => setKanjiSession(null)} className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors">
            <X size={24} />
          </button>
          <div className="flex-1">
              <div className="w-full bg-slate-800 rounded-full h-2">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(59,130,246,0.5)]" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Card Area */}
        <div className="flex-1 flex flex-col items-center justify-center relative pb-32">
           <div 
              onClick={() => setIsKanjiFlipped(!isKanjiFlipped)}
              className="cursor-pointer perspective-1000 w-full max-w-sm h-96 relative group"
           >
              <div className={`w-full h-full absolute transition-all duration-500 preserve-3d rounded-3xl shadow-2xl border border-slate-700 bg-slate-800 flex flex-col items-center justify-center p-6 ${isKanjiFlipped ? 'rotate-y-180' : ''}`}>
                  {/* Front */}
                  <div className="absolute backface-hidden flex flex-col items-center justify-center w-full h-full">
                      <span className="text-8xl font-black text-white mb-6">{currentCard.kanji}</span>
                      <p className="text-blue-400 text-xs font-bold uppercase tracking-widest border border-blue-500/30 px-3 py-1 rounded-full bg-blue-500/10">Tap to Reveal</p>
                  </div>

                  {/* Back */}
                  <div className="absolute w-full h-full backface-hidden rotate-y-180 flex flex-col items-center justify-center bg-slate-800 rounded-3xl border border-blue-500/30 p-6 text-center">
                    <h3 className="text-3xl font-bold text-white mb-1">{currentCard.meaning}</h3>
                      <div className="w-12 h-1 bg-blue-500/50 rounded-full mb-6"></div>
                      
                      <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-left w-full max-w-[240px] mb-6">
                          <div className="text-xs text-slate-500 uppercase tracking-widest">Onyomi</div>
                          <div className="text-sm font-bold text-blue-300">{currentCard.onyomi}</div>
                          
                          <div className="text-xs text-slate-500 uppercase tracking-widest">Kunyomi</div>
                          <div className="text-sm font-bold text-rose-300">{currentCard.kunyomi}</div>
                      </div>

                      <div className="bg-slate-900/50 p-3 rounded-xl w-full border border-slate-700/50">
                          <div className="text-xs text-slate-500 mb-1">Beispiel</div>
                          <div className="text-sm text-slate-300">{currentCard.examples}</div>
                      </div>
                  </div>
              </div>
           </div>
        </div>

        {/* Controls - Only visible when flipped */}
        {isKanjiFlipped && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-900/90 backdrop-blur-md border-t border-slate-800 animate-fade-in z-20">
             <div className="max-w-md mx-auto grid grid-cols-3 gap-3">
               <button 
                  onClick={() => handleKanjiResponse('again')}
                 className="py-4 rounded-xl bg-slate-800 border border-red-900/50 text-red-400 font-bold hover:bg-red-900/20 active:scale-95 transition-all flex flex-col items-center gap-1"
               >
                 <span>Nochmal</span>
                 <span className="text-[10px] opacity-60 font-normal">Vergessen</span>
               </button>
               <button 
                 onClick={() => handleKanjiResponse('good')}
                 className="py-4 rounded-xl bg-slate-800 border border-green-900/50 text-green-400 font-bold hover:bg-green-900/20 active:scale-95 transition-all flex flex-col items-center gap-1"
               >
                 <span>Gut</span>
                 <span className="text-[10px] opacity-60 font-normal">Gewusst</span>
               </button>
               <button 
                 onClick={() => handleKanjiResponse('easy')}
                 className="py-4 rounded-xl bg-slate-800 border border-blue-900/50 text-blue-400 font-bold hover:bg-blue-900/20 active:scale-95 transition-all flex flex-col items-center gap-1"
               >
                 <span>Einfach</span>
                 <span className="text-[10px] opacity-60 font-normal">Perfekt</span>
               </button>
             </div>
          </div>
        )}
      </div>
    );
  };

  const renderKanaReference = () => {
    // Helper zum Checken, ob ein Zeichen bekannt ist
    const isUnlocked = (char) => unlockedKana.includes(char);

    return (
      <div className="flex flex-col h-full animate-fade-in pb-24 bg-slate-950">
        <div className="p-6 bg-slate-900 border-b border-slate-800 sticky top-0 z-10 shadow-md">
            <h2 className="text-2xl font-bold text-white mb-1 flex items-center gap-3">
              <Grid3X3 className="text-purple-400" /> 
              Kana Tabelle
            </h2>
            <p className="text-sm text-slate-400">Deine Sammlung. Klicke für Audio.</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
           {/* HIRAGANA SECTION */}
           <div className="mb-8">
             <h3 className="text-purple-400 font-bold uppercase tracking-widest text-xs mb-4 border-b border-purple-500/20 pb-2">Hiragana</h3>
             <div className="grid grid-cols-5 gap-2">
                 {KANA_ROWS.map((rowData, i) => (
                    <React.Fragment key={i}>
                        {rowData.chars.map((charData, j) => {
                            if (!charData) return <div key={`${i}-${j}`} className="aspect-square"></div>; // Leeres Feld
                            const locked = !isUnlocked(charData.h);
                            return (
                                <button
                                    key={charData.h}
                                    disabled={locked}
                                    onClick={() => speak(charData.h)}
                                    className={`aspect-square rounded-xl flex flex-col items-center justify-center border transition-all relative overflow-hidden
                                        ${locked 
                                            ? 'bg-slate-900 border-slate-800 cursor-not-allowed' 
                                            : 'bg-slate-800 border-slate-600 hover:border-purple-400 hover:bg-slate-700 hover:shadow-[0_0_15px_rgba(168,85,247,0.3)]'
                                        }
                                    `}
                                >
                                    <span className={`text-xl font-bold mb-1 ${locked ? 'text-slate-600' : 'text-white'}`}>{charData.h}</span>
                                    <span className="text-[10px] uppercase font-bold text-slate-500">{charData.r}</span>
                                    {!locked && <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-purple-500 rounded-full"></div>}
                                </button>
                            );
                        })}
                    </React.Fragment>
                ))}
             </div>
           </div>

           {/* KATAKANA SECTION */}
           <div>
             <h3 className="text-blue-400 font-bold uppercase tracking-widest text-xs mb-4 border-b border-blue-500/20 pb-2">Katakana</h3>
             <div className="grid grid-cols-5 gap-2">
                {KANA_ROWS.map((rowData, i) => (
                    <React.Fragment key={i}>
                        {rowData.chars.map((charData, j) => {
                            if (!charData) return <div key={`k-${i}-${j}`} className="aspect-square"></div>;
                            const locked = !isUnlocked(charData.k);
                            
                            return (
                                <button
                                    key={charData.k}
                                    disabled={locked}
                                    onClick={() => speak(charData.k)}
                                    className={`aspect-square rounded-xl flex flex-col items-center justify-center border transition-all relative overflow-hidden
                                        ${locked 
                                            ? 'bg-slate-900 border-slate-800 cursor-not-allowed' 
                                            : 'bg-slate-800 border-slate-600 hover:border-blue-400 hover:bg-slate-700 hover:shadow-[0_0_15px_rgba(59,130,246,0.3)]'
                                        }
                                    `}
                                >
                                    <span className={`text-xl font-bold mb-1 ${locked ? 'text-slate-600' : 'text-white'}`}>{charData.k}</span>
                                    <span className="text-[10px] uppercase font-bold text-slate-500">{charData.r}</span>
                                    {!locked && <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-blue-500 rounded-full"></div>}
                                </button>
                            );
                        })}
                    </React.Fragment>
                ))}
             </div>
           </div>
           
           <div className="h-8"></div> {/* Spacer bottom */}
        </div>
     </div>
    );
  };

  const renderDictionary = () => {
    // 1. Filtern
    const filteredDictionary = dictionary.filter(word => {
      const search = searchTerm.toLowerCase();
      return (
        word.romaji.toLowerCase().includes(search) ||
        word.de.toLowerCase().includes(search) ||
        word.jp.includes(search) ||
        (word.kanji && word.kanji.includes(search))
      );
    });
    // 2. Sortieren: Gelernt > Ungelernt, dann Alphabetisch
    const sortedDictionary = filteredDictionary.sort((a, b) => {
        const aLearned = completedLessons.includes(a.lessonId);
        const bLearned = completedLessons.includes(b.lessonId);

        // Zuerst nach Status (Gelernt oben)
        if (aLearned && !bLearned) return -1;
        if (!aLearned && bLearned) return 1;

        // Dann alphabetisch nach Romaji
        return a.romaji.localeCompare(b.romaji);
    });

    return (
      <div className="flex flex-col h-full animate-fade-in pb-24">
        {/* Header mit Suchfeld */}
        <div className="p-6 bg-slate-900 border-b border-slate-800 sticky top-0 z-10">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
              <Library className="text-emerald-400" /> 
              Wörterbuch
            </h2>
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input 
                  type="text" 
                  placeholder="Suche (Deutsch, Japanisch, Romaji)..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-800 text-white pl-12 pr-4 py-4 rounded-2xl border border-slate-700 focus:border-emerald-500 focus:outline-none transition-all placeholder:text-slate-600 font-medium"
                />
            </div>
        </div>

        {/* Liste der Wörter */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
            
            {dictLoading && (
               <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                  <Loader2 className="animate-spin mb-4 text-emerald-500" size={32} />
                  <p>Sammle Wörter aus allen Lektionen...</p>
               </div>
            )}

            {!dictLoading && sortedDictionary.length === 0 && (
                <div className="text-center py-20 text-slate-500">
                    <p>Keine Wörter gefunden.</p>
                </div>
            )}

            {sortedDictionary.map((word, idx) => {
                const displayChar = word.kanji || word.jp;
                // Prüfen ob gelernt
                const isLearned = completedLessons.includes(word.lessonId);
                return (
                    <div key={idx} className={`border p-4 rounded-2xl flex items-center justify-between group transition-colors
                        ${isLearned 
                            ? 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800' 
                            : 'bg-slate-900/30 border-slate-800 opacity-60' // Style für ungelernte Wörter
                        }
                    `}>
                        <div className="flex items-center gap-4">
                            {/* Zeichen (Dynamische Größe) */}
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold border shadow-sm shrink-0
                                ${displayChar.length > 2 ? 'text-xs break-all leading-tight p-1' : 'text-xl'}
                                ${isLearned 
                                    ? 'bg-slate-900 text-white border-slate-700' 
                                    : 'bg-slate-900/50 text-slate-600 border-slate-800'
                                }
                            `}>
                                {displayChar}
                            </div>
                            
                            <div>
                                <div className="flex items-baseline gap-2">
                                    <span className={`font-bold text-lg ${isLearned ? 'text-emerald-400' : 'text-slate-500'}`}>
                                        {word.romaji}
                                    </span>
                                    {word.kanji && (
                                        <span className={`text-xs px-1.5 py-0.5 rounded border 
                                            ${isLearned ? 'bg-slate-900 text-slate-500 border-slate-800' : 'bg-transparent text-slate-700 border-slate-800'}
                                        `}>
                                            {word.jp}
                                        </span>
                                    )}
                                </div>
                                <p className="text-slate-300 font-medium">{word.de}</p>
                            </div>
                        </div>

                        {/* Audio Button */}
                        <button 
                            onClick={() => speak(word.jp)}
                            className={`p-3 rounded-full transition-all active:scale-95
                                ${isLearned 
                                    ? 'bg-slate-900 text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10' 
                                    : 'bg-slate-900/50 text-slate-700 hover:text-slate-500'
                                }
                            `}
                        >
                            <Volume2 size={20} />
                        </button>
                    </div>
                )
            })}
            
            {!dictLoading && (
              <div className="text-center text-xs text-slate-600 mt-8 mb-4">
                  {dictionary.length} Wörter in der Datenbank ({sortedDictionary.filter(w => completedLessons.includes(w.lessonId)).length} gelernt)
              </div>
            )}
        </div>
      </div>
    );
  };

  // --- NEUER PROFIL TAB ---
  const renderProfile = () => {
      // Statistiken berechnen
      const totalDays = 30; // Aktuell hardcoded im Plan
      const completedCount = completedLessons.length;
      const progressPercent = Math.min(100, Math.round((completedCount / totalDays) * 100));
      
      // Fehleranalyse (Top 5 Fehler)
      const topMistakes = Object.entries(mistakeStats)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 5);

      // --- DYNAMISCHER SKILL TEXT ---
      const getSkillLevel = () => {
        const count = completedLessons.length;
        if (count >= 29) return { title: "N5 Anwärter", desc: "Du kannst dich vorstellen, über Hobbys sprechen und grundlegende Kanji lesen." };
        if (count >= 22) return { title: "Fortgeschrittener Anfänger", desc: "Du kannst Wünsche äußern ('Ich will...') und Leute höflich um etwas bitten." };
        if (count >= 15) return { title: "Tourist", desc: "Du kannst nach der Uhrzeit fragen, Preise verstehen und im Supermarkt einkaufen." };
        if (count >= 8)  return { title: "Beobachter", desc: "Du kannst Dinge und Orte beschreiben: 'Das ist lecker', 'Dort ist ein Hund'." };
        if (count >= 3)  return { title: "Neuling", desc: "Du kannst einfache Sätze bilden: 'Ich bin Student', 'Ich esse Sushi'." };
        return { title: "Reisender", desc: "Du stehst ganz am Anfang. Deine Reise beginnt mit den ersten Hiragana." };
      };
      
      const skill = getSkillLevel();

      return (
          <div className="flex flex-col h-full animate-fade-in pb-24 overflow-y-auto no-scrollbar">
              {/* Header */}
              <div className="bg-gradient-to-br from-violet-600 to-fuchsia-600 p-8 rounded-b-3xl shadow-xl border-b border-white/10 relative overflow-hidden mb-6">
                  <div className="absolute top-0 right-0 p-4 opacity-20 pointer-events-none">
                      <Trophy size={140} />
                  </div>
                  <div className="relative z-10">
                      <div className="text-violet-200 font-bold uppercase tracking-widest text-xs mb-2">Dein Profil</div>
                      <h2 className="text-3xl font-bold text-white mb-1">Fortschritt</h2>
                      <p className="text-violet-100 opacity-90">Bleib dran, du machst das super!</p>
                  </div>
              </div>

              <div className="px-6 space-y-6">
                  
                  {/* Skill Card (NEU) */}
                  <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 rounded-2xl border border-slate-700 relative overflow-hidden group">
                      <div className="absolute -right-6 -top-6 bg-emerald-500/10 w-24 h-24 rounded-full blur-xl group-hover:bg-emerald-500/20 transition-colors"></div>
                      <div className="flex items-start gap-4 relative z-10">
                          <div className="bg-emerald-500/20 p-3 rounded-xl text-emerald-400 shrink-0">
                              <Sparkles size={24} />
                          </div>
                          <div>
                              <div className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1">Aktuelles Level</div>
                              <h3 className="text-xl font-bold text-white mb-2">{skill.title}</h3>
                              <p className="text-sm text-slate-400 leading-relaxed italic">"{skill.desc}"</p>
                          </div>
                      </div>
                  </div>

                  {/* Main Stats Grid */}
                  <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 flex flex-col items-center justify-center text-center gap-2">
                          <div className="bg-yellow-500/20 p-3 rounded-full text-yellow-500 mb-1">
                              <Star size={24} fill="currentColor" />
                          </div>
                          <div>
                              <div className="text-2xl font-bold text-white">{xp}</div>
                              <div className="text-xs text-slate-400 font-bold uppercase">Gesamt XP</div>
                          </div>
                      </div>
                      <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 flex flex-col items-center justify-center text-center gap-2">
                          <div className="bg-orange-500/20 p-3 rounded-full text-orange-500 mb-1">
                              <Flame size={24} fill="currentColor" />
                          </div>
                          <div>
                              <div className="text-2xl font-bold text-white">{streak}</div>
                              <div className="text-xs text-slate-400 font-bold uppercase">Tage Streak</div>
                          </div>
                      </div>
                  </div>

                  {/* Lesson Progress */}
                  <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                      <div className="flex justify-between items-end mb-4">
                          <div>
                              <h3 className="font-bold text-white text-lg flex items-center gap-2">
                                  <BookOpen size={20} className="text-blue-400"/> 
                                  Lernplan
                              </h3>
                              <p className="text-xs text-slate-400">30 Tage Challenge</p>
                          </div>
                          <div className="text-right">
                              <div className="text-2xl font-bold text-blue-400">{progressPercent}%</div>
                          </div>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-4 overflow-hidden border border-slate-700">
                          <div 
                              className="bg-blue-500 h-full rounded-full transition-all duration-1000 ease-out relative" 
                              style={{ width: `${progressPercent}%` }}
                          >
                              <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                          </div>
                      </div>
                      <div className="mt-3 text-right text-xs text-slate-500 font-mono">
                          {completedCount} von {totalDays} Lektionen abgeschlossen
                      </div>
                  </div>

                  {/* Weakness Analyzer */}
                  {topMistakes.length > 0 && (
                      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                          <h3 className="font-bold text-white text-lg flex items-center gap-2 mb-4">
                              <BarChart3 size={20} className="text-rose-400"/> 
                              Häufigste Fehler
                          </h3>
                          <div className="space-y-4">
                              {topMistakes.map(([id, count], idx) => (
                                  <div key={id} className="relative">
                                      <div className="flex justify-between text-sm mb-1">
                                          <span className="font-bold text-slate-300 truncate max-w-[200px]">
                                              {/* Versuch, den ID-String etwas lesbarer zu machen falls möglich */}
                                              {id.startsWith('t') ? `Aufgabe ${id}` : id}
                                          </span>
                                          <span className="text-rose-400 font-bold">{count}x falsch</span>
                                      </div>
                                      <div className="w-full bg-slate-900 rounded-full h-2">
                                          <div 
                                              className="bg-rose-500 h-2 rounded-full" 
                                              style={{ width: `${Math.min(100, count * 10)}%` }} // Skalierung für Visualisierung
                                          ></div>
                                      </div>
                                  </div>
                              ))}
                          </div>
                          <div className="mt-4 p-3 bg-rose-500/10 rounded-xl text-xs text-rose-300 flex gap-2 items-start border border-rose-500/20">
                              <Info size={14} className="shrink-0 mt-0.5"/>
                              Diese Begriffe bereiten dir Schwierigkeiten. Wir werden sie in zukünftigen Wiederholungen öfter abfragen.
                          </div>
                      </div>
                  )}

                  {/* Danger Zone / Settings */}
                  <div className="pt-8">
                      <div className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-4 ml-2">Einstellungen</div>
                      <button 
                          onClick={handleResetProgress}
                          className="w-full bg-slate-900 border border-red-900/50 p-4 rounded-2xl flex items-center gap-4 text-red-400 hover:bg-red-900/10 hover:border-red-500/50 transition-all group"
                      >
                          <div className="bg-red-500/10 p-3 rounded-full group-hover:bg-red-500 group-hover:text-white transition-colors">
                              <RotateCcw size={20} />
                          </div>
                          <div className="text-left">
                              <div className="font-bold">Fortschritt zurücksetzen</div>
                              <div className="text-xs opacity-70">Löscht alle XP, Lektionen und Statistiken.</div>
                          </div>
                      </button>
                      <div className="text-center text-[10px] text-slate-700 mt-8 font-mono">
                          Build v0.5.2 • Made with ❤️
                      </div>
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 font-sans text-slate-200 select-none overflow-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&family=Noto+Sans+JP:wght@400;500;700;900&display=swap');
        body { font-family: 'Inter', 'Noto Sans JP', sans-serif; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes pop-in { 0% { opacity: 0; transform: scale(0.5); } 80% { transform: scale(1.1); } 100% { opacity: 1; transform: scale(1); } }
        .animate-pop-in { animation: pop-in 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        {loadingLesson && (
           <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center animate-fade-in">
             <Loader2 className="animate-spin text-rose-500 mb-2" size={48} />
             <span className="text-rose-400 font-bold">Lade Lektion...</span>
           </div>
        )}
        <div className="absolute inset-0 max-w-md mx-auto h-full flex flex-col p-4">
           {currentLesson || isReviewingMistakes ? (
              kanjiSession ? renderKanjiPractice() : renderActiveLesson()
           ) : (
              // TAB NAVIGATION CONTENT
              activeTab === 'home' ? renderHome() :
              activeTab === 'kana_table' ? renderKanaReference() :
              activeTab === 'kanji' ? renderKanjiPractice() :
              activeTab === 'dictionary' ? renderDictionary() :
              activeTab === 'profile' ? renderProfile() : 
              <div className="flex items-center justify-center h-full text-slate-500">Coming Soon</div>
           )}
        </div>
      </main>

      {/* Bottom Navigation */}
      {!currentLesson && !kanjiSession && !isReviewingMistakes && (
        <nav className="shrink-0 border-t border-slate-800 bg-slate-900/80 backdrop-blur-xl p-2 pb-6 z-50">
          <div className="max-w-md mx-auto grid grid-cols-5 gap-1">
            {[
              { id: 'home', icon: Home, label: 'Lernen' },
              { id: 'kana_table', icon: Grid3X3, label: 'Kana' },
              { id: 'kanji', icon: Stamp, label: 'Kanji' },
              { id: 'dictionary', icon: Library, label: 'Lexikon' },
              { id: 'profile', icon: Trophy, label: 'Profil' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center p-2 rounded-2xl transition-all duration-300
                  ${activeTab === tab.id ? 'text-rose-500 bg-rose-500/10' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}
                `}
              >
                <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
                <span className="text-[10px] font-bold mt-1">{tab.label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
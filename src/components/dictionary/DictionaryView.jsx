import { useState, useMemo } from 'react';
import { BookMarked, Search } from 'lucide-react';
import { AudioButton } from '../common/AudioButton.jsx';
import { StateMessage } from '../common/StateMessage.jsx';

export function DictionaryView({
  language,
  entries,
  loading,
  completedLessons,
  speak,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'learned' | 'open'

  const learnedSet = useMemo(() => new Set(completedLessons), [completedLessons]);

  const learnedCount = useMemo(
    () => entries.filter((item) => learnedSet.has(item.lessonId)).length,
    [entries, learnedSet]
  );

  const visibleEntries = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return entries
      .filter((word) => {
        const isLearned = learnedSet.has(word.lessonId);
        if (filter === 'learned' && !isLearned) return false;
        if (filter === 'open' && isLearned) return false;

        if (!query) return true;
        return (
          (word.term || '').toLowerCase().includes(query) ||
          (word.translation || '').toLowerCase().includes(query) ||
          (word.category || '').toLowerCase().includes(query) ||
          (word.example || '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const aLearned = learnedSet.has(a.lessonId);
        const bLearned = learnedSet.has(b.lessonId);
        if (aLearned && !bLearned) return -1;
        if (!aLearned && bLearned) return 1;
        return (a.term || '').localeCompare(b.term || '', language.targetLanguage.code);
      });
  }, [entries, searchTerm, filter, learnedSet, language.targetLanguage.code]);

  return (
    <div className="view-scroll view-scroll--flush no-scrollbar animate-enter">
      <header className="sticky-header">
        <h1 className="sticky-header__title">
          <BookMarked size={22} style={{ color: 'var(--success)' }} />
          <span>{language.ui.dictionaryTitle}</span>
        </h1>

        <div className="search-wrap">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={language.ui.dictionaryPlaceholder}
            className="search-input"
            aria-label="Wörterbuch durchsuchen"
          />
        </div>

        <div className="filter-pills">
          {[
            { id: 'all', label: `Alle (${entries.length})` },
            { id: 'learned', label: `Gelernt (${learnedCount})` },
            { id: 'open', label: `Offen (${Math.max(0, entries.length - learnedCount)})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`filter-pill ${filter === item.id ? 'is-active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <StateMessage type="loading" message="Sammle Vokabeln aus allen Lektionen…" />
      ) : visibleEntries.length === 0 ? (
        <StateMessage
          type="empty"
          title="Keine Einträge gefunden"
          message="Versuche einen anderen Suchbegriff oder wähle den Filter „Alle“."
        />
      ) : (
        <div className="vocab-list">
          {visibleEntries.map((word) => {
            const isLearned = learnedSet.has(word.lessonId);
            return (
              <article
                key={`${word.lessonId}_${word.term}`}
                className={`vocab-card ${isLearned ? '' : 'is-unlearned'}`}
              >
                <div className="vocab-card__body">
                  <div className="vocab-card__head">
                    <span className="vocab-term">{word.term}</span>
                    {word.grammar && <span className="vocab-tag">{word.grammar}</span>}
                    {isLearned && <span className="vocab-tag vocab-tag--learned">Gelernt</span>}
                  </div>
                  <div className="vocab-translation">{word.translation}</div>
                  {word.example && <div className="vocab-example">„{word.example}“</div>}
                </div>

                <AudioButton
                  text={word.audioText || word.term}
                  speak={speak}
                  size="md"
                  muted={!isLearned}
                  ariaLabel={`${word.term} anhören`}
                />
              </article>
            );
          })}

          <div className="vocab-footer-note">
            {entries.length} Alltagswörter & Phrasen · {learnedCount} bereits gelernt
          </div>
        </div>
      )}
    </div>
  );
}

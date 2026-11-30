import { useState } from 'react';
import { Compass, Volume2 } from 'lucide-react';
import { StateMessage } from '../common/StateMessage.jsx';

export function ReferenceView({ language, referenceData, loading, error, speak }) {
  const [selectedSectionId, setSelectedSectionId] = useState(null);

  if (error) {
    return (
      <StateMessage
        type="error"
        title="Sprach-Guide konnte nicht geladen werden"
        message={error}
      />
    );
  }

  if (loading || !referenceData) {
    return <StateMessage type="loading" message="Lade Sprach-Guide…" />;
  }

  const sections = referenceData.sections || [];
  const activeSection =
    sections.find((s) => s.id === selectedSectionId) || sections[0] || null;

  return (
    <div className="view-scroll view-scroll--flush no-scrollbar animate-enter">
      <header className="sticky-header">
        <h1 className="sticky-header__title">
          <Compass size={22} style={{ color: 'var(--accent)' }} />
          <span>{language.ui.referenceTitle}</span>
        </h1>
        <p className="sticky-header__sub">{language.ui.referenceSubtitle}</p>

        {sections.length > 1 && (
          <div className="ref-tabs no-scrollbar" role="tablist">
            {sections.map((sec) => {
              const isActive = activeSection?.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`ref-tab ${isActive ? 'is-active' : ''}`}
                >
                  {sec.tabLabel || sec.title}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {activeSection && (
        <div className="ref-body animate-enter" key={activeSection.id}>
          {activeSection.kind === 'phonetics' &&
            activeSection.items.map((item, idx) => (
              <article key={idx} className="phonetic-card">
                <div className="phonetic-card__top">
                  <span className="phonetic-pattern">{item.pattern}</span>
                  <span className="phonetic-sound">{item.sound}</span>
                </div>
                <p className="phonetic-rule">{item.rule}</p>
                <div className="phonetic-examples">
                  {item.examples.map((ex, eIdx) => (
                    <button
                      key={eIdx}
                      type="button"
                      onClick={() => speak(ex.term)}
                      className="phonetic-chip"
                    >
                      <Volume2 size={14} style={{ color: 'var(--accent)' }} />
                      <span className="phonetic-chip__term">{ex.term}</span>
                      <span className="phonetic-chip__hint">
                        ({ex.phonetic} · {ex.translation})
                      </span>
                    </button>
                  ))}
                </div>
              </article>
            ))}

          {activeSection.kind === 'tables' &&
            activeSection.tables.map((table, tIdx) => (
              <section key={tIdx} className="ref-table-card">
                <div className="ref-table-card__head">
                  <h2 className="ref-table-card__title">{table.title}</h2>
                  {table.description && (
                    <p className="ref-table-card__desc">{table.description}</p>
                  )}
                </div>

                <div className="ref-table-wrap no-scrollbar">
                  <table className="ref-table">
                    <thead>
                      <tr>
                        {table.columns.map((col, cIdx) => (
                          <th key={cIdx}>{col}</th>
                        ))}
                        <th aria-label="Audio" style={{ width: '28px' }} />
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, rIdx) => {
                        const clickable = Boolean(row.audioText);
                        return (
                          <tr
                            key={rIdx}
                            className={clickable ? 'is-clickable' : ''}
                            onClick={clickable ? () => speak(row.audioText) : undefined}
                          >
                            {row.cells.map((cell, cIdx) => (
                              <td key={cIdx} className={cIdx === 0 ? 'ref-table__key' : ''}>
                                {cell}
                              </td>
                            ))}
                            <td style={{ textAlign: 'right' }}>
                              {clickable && (
                                <Volume2 size={14} style={{ color: 'var(--accent)' }} />
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}

          {/* Generische Unterstützung für Schriftzeichen-Tabellen (z. B. Kana / Hangul in anderen Sprachpaketen) */}
          {activeSection.kind === 'character_grid' &&
            activeSection.groups.map((group, gIdx) => (
              <section key={gIdx} className="ref-table-card" style={{ padding: '14px' }}>
                <h2 className="ref-table-card__title" style={{ marginBottom: '10px' }}>
                  {group.title}
                </h2>
                <div
                  className="char-grid"
                  style={{
                    gridTemplateColumns: `repeat(${group.columns || 5}, 1fr)`,
                  }}
                >
                  {group.items.map((item, iIdx) =>
                    !item ? (
                      <div key={iIdx} />
                    ) : (
                      <button
                        key={iIdx}
                        type="button"
                        onClick={() => speak(item.audioText || item.char)}
                        className="char-tile"
                      >
                        <span className="char-tile__glyph">{item.char}</span>
                        <span className="char-tile__reading">{item.reading}</span>
                      </button>
                    )
                  )}
                </div>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}

import { useState, useMemo } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Flame,
  Gauge,
  Moon,
  Play,
  RotateCcw,
  Smartphone,
  Star,
  Sun,
  Volume2,
} from 'lucide-react';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { RankBadge } from '../common/RankBadge.jsx';
import { ConfirmModal } from '../common/ConfirmModal.jsx';
import { SyncModal } from './SyncModal.jsx';

export function ProfileView({
  language,
  manifest,
  completedLessons,
  xp,
  elo,
  levelInfo,
  rankInfo,
  streak,
  streakBonus,
  topMistakes,
  practiceableMistakeCount,
  preferences,
  onStartMistakePractice,
  onTogglePreference,
  onResetProgress,
  getExportSnapshot,
  onImportSnapshot,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  const totalCoreLessons = useMemo(() => {
    if (!manifest?.modules) return 0;
    return manifest.modules
      .filter((m) => m.variant !== 'special')
      .reduce((acc, mod) => acc + mod.lessons.length, 0);
  }, [manifest]);

  const completedCoreCount = useMemo(() => {
    if (!manifest?.modules) return completedLessons.length;
    const coreIds = new Set();
    manifest.modules
      .filter((m) => m.variant !== 'special')
      .forEach((mod) => {
        mod.lessons.forEach((l) => coreIds.add(`${mod.id}_${l.id}`));
      });
    return completedLessons.filter((id) => coreIds.has(id)).length;
  }, [manifest, completedLessons]);

  const progressPercent =
    totalCoreLessons > 0
      ? Math.min(100, Math.round((completedCoreCount / totalCoreLessons) * 100))
      : 0;

  const currentSkill = useMemo(() => {
    const levels = language.skillLevels || [];
    return (
      levels.find((lvl) => completedCoreCount >= lvl.minLessons) ||
      levels[levels.length - 1] || {
        title: 'Unterwegs',
        description: 'Jeder Satz bringt dich weiter.',
      }
    );
  }, [language.skillLevels, completedCoreCount]);

  return (
    <div className="view-scroll view-scroll--flush no-scrollbar animate-enter">
      <header className="profile-banner">
        {Array.isArray(language.ribbonColors) && language.ribbonColors.length === 3 && (
          <div className="hero-card__ribbon" aria-hidden="true">
            <span style={{ backgroundColor: language.ribbonColors[0] }} />
            <span style={{ backgroundColor: language.ribbonColors[1] }} />
            <span style={{ backgroundColor: language.ribbonColors[2] }} />
          </div>
        )}
        <div className="profile-banner__eyebrow">Dein Profil · {language.targetLanguage.name}</div>
        <h1 className="profile-banner__title">Lernfortschritt</h1>
        <p className="profile-banner__sub">Kleine Schritte jeden Tag machen den Unterschied.</p>
      </header>

      <div className="profile-body">
        {/* Skill-Elo & Liga-Rang */}
        <section className="surface-card">
          <div className="rank-summary-row">
            <div className="rank-summary-row__left">
              <RankBadge rank={rankInfo.current} variant="emblem" />
              <div>
                <div className="level-card__eyebrow">Sprach-Rang</div>
                <h2 className="level-card__title" style={{ marginTop: '1px' }}>
                  {rankInfo.current.name}
                  {rankInfo.current.nativeName ? ` · ${rankInfo.current.nativeName}` : ''}
                </h2>
              </div>
            </div>

            <div className="rank-elo-big">
              <div className="rank-elo-big__num">{elo}</div>
              <div className="rank-elo-big__lbl">Elo</div>
            </div>
          </div>

          <ProgressBar value={rankInfo.progressPercent} variant="gold" />
          <div className="level-mini-row" style={{ marginTop: '7px', marginBottom: '10px' }}>
            <span>
              {rankInfo.next
                ? `Noch ${rankInfo.eloToNext} Elo bis ${rankInfo.next.name}`
                : 'Höchster Rang erreicht'}
            </span>
            <span>{rankInfo.progressPercent}%</span>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
            <div className="level-mini-row" style={{ marginTop: 0 }}>
              <span>Level {levelInfo.level}</span>
              <span>
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
              </span>
            </div>
            <ProgressBar value={levelInfo.progressPercent} variant="default" />
          </div>
        </section>

        {/* Alltags-Stufe */}
        <section className="surface-card level-card">
          <div className="level-card__icon" aria-hidden="true">
            <Award size={23} />
          </div>
          <div>
            <div className="level-card__eyebrow">Aktuelle Alltags-Stufe</div>
            <h2 className="level-card__title">{currentSkill.title}</h2>
            <p className="level-card__desc">{currentSkill.description}</p>
          </div>
        </section>

        <section className="kpi-grid" aria-label="Kennzahlen">
          <div className="kpi-card">
            <div className="kpi-card__icon kpi-card__icon--xp">
              <Star size={20} fill="currentColor" />
            </div>
            <div className="kpi-card__value">{xp}</div>
            <div className="kpi-card__label">Gesamt XP</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-card__icon kpi-card__icon--streak">
              <Flame size={20} fill="currentColor" />
            </div>
            <div className="kpi-card__value">{streak}</div>
            <div className="kpi-card__label">
              Streak {streakBonus?.multiplier > 1 ? `(${streakBonus.label} XP)` : ''}
            </div>
          </div>
        </section>

        <section className="surface-card">
          <div className="card-head-row">
            <div>
              <h2 className="card-title">
                <BookOpen size={18} style={{ color: 'var(--accent)' }} />
                <span>Lernplan</span>
              </h2>
              <p className="card-subtitle">{language.ui.progressSubtitle}</p>
            </div>
            <div className="card-percent">{progressPercent}%</div>
          </div>

          <ProgressBar value={progressPercent} trackVariant="thick" variant="success" />

          <div
            style={{
              marginTop: '10px',
              textAlign: 'right',
              fontSize: '0.77rem',
              color: 'var(--ink-muted)',
              fontWeight: 700,
            }}
          >
            {completedCoreCount} von {totalCoreLessons} Lektionen abgeschlossen
          </div>
        </section>

        {topMistakes.length > 0 && (
          <section className="surface-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <h2 className="card-title">
                <BarChart3 size={18} style={{ color: 'var(--danger)' }} />
                <span>Häufigste Stolperstellen</span>
              </h2>
            </div>

            <div className="mistake-list">
              {topMistakes.map((item) => (
                <div key={item.id}>
                  <div className="mistake-row__top">
                    <span className="mistake-row__label">{item.label}</span>
                    <span className="mistake-row__count">{item.count}×</span>
                  </div>
                  <ProgressBar value={Math.min(100, item.count * 20)} variant="danger" />
                </div>
              ))}
            </div>

            {practiceableMistakeCount > 0 && (
              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={onStartMistakePractice}
                  className="btn btn--primary btn--full btn--sm"
                >
                  <Play size={15} fill="currentColor" />
                  <span>Stolperstellen jetzt üben ({practiceableMistakeCount})</span>
                </button>
              </div>
            )}
          </section>
        )}

        <section className="settings-group">
          <div className="settings-label">Einstellungen & Daten</div>

          <button
            type="button"
            onClick={() => setSyncOpen(true)}
            className="setting-row"
          >
            <div className="setting-row__left">
              <div className="setting-icon">
                <Smartphone size={18} />
              </div>
              <div>
                <div className="setting-title">Gerätewechsel</div>
                <div className="setting-desc">6-Stellen Live-Code, QR-Code oder Offline-Code</div>
              </div>
            </div>
            <span className="toggle-chip">Sync</span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePreference('darkMode')}
            className="setting-row"
          >
            <div className="setting-row__left">
              <div className="setting-icon">
                {preferences.darkMode ? <Sun size={18} /> : <Moon size={18} />}
              </div>
              <div>
                <div className="setting-title">Erscheinungsbild</div>
                <div className="setting-desc">Zwischen hellem Papier- und dunklem Espresso-Look wechseln</div>
              </div>
            </div>
            <span className={`toggle-chip ${preferences.darkMode ? 'is-on' : ''}`}>
              {preferences.darkMode ? 'Dunkel' : 'Hell'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePreference('slowSpeech')}
            className="setting-row"
          >
            <div className="setting-row__left">
              <div className="setting-icon">
                <Gauge size={18} />
              </div>
              <div>
                <div className="setting-title">Langsamere Sprachausgabe</div>
                <div className="setting-desc">Deutlicheres Tempo zum Mitsprechen</div>
              </div>
            </div>
            <span className={`toggle-chip ${preferences.slowSpeech ? 'is-on' : ''}`}>
              {preferences.slowSpeech ? 'Langsam' : 'Normal'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePreference('soundEffects')}
            className="setting-row"
          >
            <div className="setting-row__left">
              <div className="setting-icon">
                <Volume2 size={18} />
              </div>
              <div>
                <div className="setting-title">Feedback-Töne</div>
                <div className="setting-desc">Dezente Klänge bei richtigen Antworten</div>
              </div>
            </div>
            <span className={`toggle-chip ${preferences.soundEffects ? 'is-on' : ''}`}>
              {preferences.soundEffects ? 'An' : 'Aus'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="setting-row setting-row--danger"
          >
            <div className="setting-row__left">
              <div className="setting-icon setting-icon--danger">
                <RotateCcw size={18} />
              </div>
              <div>
                <div className="setting-title">Fortschritt zurücksetzen</div>
                <div className="setting-desc">
                  Löscht alle XP, Elo, Lektionen und Statistiken für {language.targetLanguage.name}.
                </div>
              </div>
            </div>
          </button>
        </section>
      </div>

      <SyncModal
        open={syncOpen}
        language={language}
        getExportSnapshot={getExportSnapshot}
        onImportSnapshot={onImportSnapshot}
        onClose={() => setSyncOpen(false)}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Fortschritt zurücksetzen?"
        description={`Alle gespeicherten Lektionen, XP, Elo, Streaks und Fehlerstatistiken für ${language.targetLanguage.name} werden unwiderruflich gelöscht.`}
        confirmLabel="Ja, zurücksetzen"
        cancelLabel="Abbrechen"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          onResetProgress();
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}

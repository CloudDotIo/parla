import { Check, Clock, Flame, ArrowRight } from 'lucide-react';
import { ProgressBar } from '../common/ProgressBar.jsx';

export function DailyPlanCard({
  language,
  todayMinutes,
  streak,
  streakBonus,
  elo,
  rankInfo,
  nextLessonEntry,
  onStartNext,
}) {
  const goal = language.dailyGoalMinutes || 20;
  const goalPercent = Math.min(100, Math.round((todayMinutes / goal) * 100));
  const goalReached = todayMinutes >= goal;

  return (
    <section className="hero-card" aria-label="Tagesplan">
      {Array.isArray(language.ribbonColors) && language.ribbonColors.length === 3 && (
        <div className="hero-card__ribbon" aria-hidden="true">
          <span style={{ backgroundColor: language.ribbonColors[0] }} />
          <span style={{ backgroundColor: language.ribbonColors[1] }} />
          <span style={{ backgroundColor: language.ribbonColors[2] }} />
        </div>
      )}

      <div className="hero-card__top-row">
        <div className="hero-card__eyebrow" style={{ marginBottom: 0 }}>
          {language.ui.heroEyebrow}
        </div>
        {rankInfo?.current && (
          <span className="hero-elo-chip">
            {rankInfo.current.name} · {elo} Elo
          </span>
        )}
      </div>

      <h1 className="hero-card__title">{language.ui.heroTitle}</h1>
      <p className="hero-card__subtitle">{language.ui.heroSubtitle}</p>

      <div className="hero-stats">
        <div className="hero-stat">
          <div className="hero-stat__icon">
            <Clock size={18} />
          </div>
          <div>
            <div className="hero-stat__label">Heute</div>
            <div className="hero-stat__value">
              {todayMinutes} / {goal} Min
            </div>
          </div>
        </div>

        <div className="hero-stat">
          <div className="hero-stat__icon hero-stat__icon--flame">
            <Flame size={18} fill="currentColor" />
          </div>
          <div>
            <div className="hero-stat__label">Streak</div>
            <div className="hero-stat__value">
              {streak} {streak === 1 ? 'Tag' : 'Tage'}
              {streakBonus?.multiplier > 1 && (
                <span className="streak-mult-badge">{streakBonus.label}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="hero-progress">
        <ProgressBar
          value={goalPercent}
          variant={goalReached ? 'success' : 'hero'}
          trackVariant="hero"
        />
        {goalReached && (
          <div className="goal-done-badge animate-pop">
            <Check size={13} strokeWidth={3} />
            <span>Tagesziel erreicht!</span>
          </div>
        )}
      </div>

      {nextLessonEntry && (
        <button
          type="button"
          className="hero-continue"
          onClick={() => onStartNext(nextLessonEntry.module, nextLessonEntry.lesson)}
        >
          <div>
            <div className="hero-continue__kicker">Nächster Schritt</div>
            <div className="hero-continue__title">{nextLessonEntry.lesson.title}</div>
          </div>
          <span className="hero-continue__arrow" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </button>
      )}
    </section>
  );
}

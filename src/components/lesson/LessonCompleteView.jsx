import { Award, Sparkles } from 'lucide-react';
import { RankBadge } from '../common/RankBadge.jsx';
import { CelebrationBurst } from '../common/CelebrationBurst.jsx';
import { useCountUp } from '../../hooks/useCountUp.js';

export function LessonCompleteView({ summary, onDone }) {
  const totalXp = summary?.totalEarnedXp ?? summary?.earnedXp ?? 0;
  const eloDelta = summary?.eloDelta || 0;
  const accuracy = summary?.accuracy ?? 100;

  const animatedXp = useCountUp(totalXp, { duration: 680, delay: 140 });
  const animatedEloDelta = useCountUp(eloDelta, { duration: 640, delay: 200 });
  const animatedAccuracy = useCountUp(accuracy, { duration: 680, delay: 240 });

  if (!summary) return null;

  const isGrand = Boolean(summary.rankedUp || summary.leveledUp);
  const eloText = animatedEloDelta > 0 ? `+${animatedEloDelta}` : `${animatedEloDelta}`;

  return (
    <div className="celebrate-screen animate-enter">
      <div className="celebrate-emblem">
        <CelebrationBurst variant={isGrand ? 'grand' : 'celebrate'} />
        <svg
          width="38"
          height="38"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path className="check-draw-path" d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h2 className="celebrate-title">
        {summary.isMistakePractice ? 'Stolperstellen gemeistert!' : 'Lektion gemeistert!'}
      </h2>
      <p className="celebrate-sub">{summary.title}</p>

      {summary.rankedUp && summary.newRank && (
        <div className="reward-banner reward-banner--sheen animate-pop">
          <Award size={18} />
          <span>Neuer Rang erreicht:</span>
          <RankBadge rank={summary.newRank} showNative />
        </div>
      )}

      {summary.leveledUp && (
        <div className="reward-banner reward-banner--sheen animate-pop">
          <Sparkles size={17} />
          <span>Level-Up! Du bist jetzt Level {summary.newLevel}.</span>
        </div>
      )}

      <div className="complete-stats">
        <div className="complete-stat">
          <div className="complete-stat__val">+{animatedXp}</div>
          <div className="complete-stat__lbl">XP</div>
        </div>
        <div className="complete-stat">
          <div className="complete-stat__val">{eloText}</div>
          <div className="complete-stat__lbl">Elo ({summary.newElo})</div>
        </div>
        <div className="complete-stat">
          <div className="complete-stat__val">{animatedAccuracy}%</div>
          <div className="complete-stat__lbl">Treffer</div>
        </div>
      </div>

      <div className="reward-chips">
        {summary.streakMultiplier > 1 && (
          <span className="reward-chip reward-chip--pos">
            {summary.streakMultiplierLabel} Streak-Bonus
          </span>
        )}
        {summary.questBonusXp > 0 && (
          <span className="reward-chip reward-chip--pos">
            Tages-Quest +{summary.questBonusXp} XP
          </span>
        )}
        {summary.priorCompletions >= 2 && (
          <span className="reward-chip">
            Wiederholung ({Math.round((summary.repeatFactor || 0.25) * 100)}% XP)
          </span>
        )}
      </div>

      {summary.farmingCapped && (
        <p className="reward-note">
          Für diese Lektion ist dein Elo bereits ausgeschöpft – neue oder höhere Etappen bringen
          dein Sprach-Elo weiter nach oben.
        </p>
      )}

      <div style={{ width: '100%', maxWidth: '300px', marginTop: '8px' }}>
        <button type="button" onClick={onDone} className="btn btn--success btn--full">
          Weiter
        </button>
      </div>
    </div>
  );
}

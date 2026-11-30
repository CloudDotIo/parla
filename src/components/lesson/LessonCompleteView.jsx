import { Award, Check, Sparkles } from 'lucide-react';
import { RankBadge } from '../common/RankBadge.jsx';

export function LessonCompleteView({ summary, onDone }) {
  if (!summary) return null;

  const eloDelta = summary.eloDelta || 0;
  const eloText = eloDelta > 0 ? `+${eloDelta}` : `${eloDelta}`;
  const totalXp = summary.totalEarnedXp ?? summary.earnedXp ?? 0;

  return (
    <div className="celebrate-screen animate-enter">
      <div className="celebrate-emblem">
        <Check size={38} strokeWidth={2.8} />
      </div>

      <h2 className="celebrate-title">
        {summary.isMistakePractice ? 'Stolperstellen gemeistert!' : 'Lektion gemeistert!'}
      </h2>
      <p className="celebrate-sub">{summary.title}</p>

      {summary.rankedUp && summary.newRank && (
        <div className="reward-banner animate-pop">
          <Award size={18} />
          <span>Neuer Rang erreicht:</span>
          <RankBadge rank={summary.newRank} showNative />
        </div>
      )}

      {summary.leveledUp && (
        <div className="reward-banner animate-pop">
          <Sparkles size={17} />
          <span>Level-Up! Du bist jetzt Level {summary.newLevel}.</span>
        </div>
      )}

      <div className="complete-stats">
        <div className="complete-stat">
          <div className="complete-stat__val">+{totalXp}</div>
          <div className="complete-stat__lbl">XP</div>
        </div>
        <div className="complete-stat">
          <div className="complete-stat__val">{eloText}</div>
          <div className="complete-stat__lbl">Elo ({summary.newElo})</div>
        </div>
        <div className="complete-stat">
          <div className="complete-stat__val">{summary.accuracy}%</div>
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

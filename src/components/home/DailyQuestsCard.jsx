import { Check, Target } from 'lucide-react';

export function DailyQuestsCard({ quests }) {
  if (!Array.isArray(quests) || quests.length === 0) return null;

  const doneCount = quests.filter((q) => q.completed).length;

  return (
    <section className="quests-card" aria-label="Tages-Quests">
      <div className="quests-card__head">
        <h2 className="quests-card__title">
          <Target size={16} style={{ color: 'var(--accent)' }} />
          <span>Tages-Quests</span>
        </h2>
        <span className={`module-count-pill ${doneCount === quests.length ? 'is-done' : ''}`}>
          {doneCount}/{quests.length}
        </span>
      </div>

      <div className="quests-list">
        {quests.map((quest) => (
          <div key={quest.id} className={`quest-row ${quest.completed ? 'is-done' : ''}`}>
            <div className="quest-row__left">
              <span className="quest-check" aria-hidden="true">
                {quest.completed ? (
                  <Check size={13} strokeWidth={3} />
                ) : (
                  `${quest.current}/${quest.target}`
                )}
              </span>
              <span className="quest-row__title">{quest.title}</span>
            </div>
            <span className="quest-row__xp">
              {quest.completed ? '✓ ' : '+'}
              {quest.rewardXp} XP
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

import { Shield, Award, Crown, Gem, Medal } from 'lucide-react';

const RANK_ICONS = {
  bronze: Shield,
  silver: Medal,
  gold: Award,
  platinum: Crown,
  diamond: Gem,
};

export function RankBadge({ rank, showNative = false, variant = 'pill' }) {
  if (!rank) return null;
  const Icon = RANK_ICONS[rank.id] || Shield;

  if (variant === 'emblem') {
    return (
      <div className={`rank-emblem rank-emblem--${rank.id}`} aria-hidden="true">
        <Icon size={24} />
      </div>
    );
  }

  return (
    <span className={`rank-pill rank-pill--${rank.id}`}>
      <Icon size={13} />
      <span>
        {rank.name}
        {showNative && rank.nativeName ? ` · ${rank.nativeName}` : ''}
      </span>
    </span>
  );
}

import { Volume2 } from 'lucide-react';

export function AudioButton({
  text,
  speak,
  slow = false,
  size = 'sm',
  label = null,
  muted = false,
  ariaLabel = 'Vorlesen',
}) {
  const handleClick = (e) => {
    e.stopPropagation();
    if (text && speak) {
      speak(text, { slow });
    }
  };

  const iconSize = size === 'lg' ? 24 : size === 'md' ? 19 : 16;
  const sizeClass = label ? 'audio-btn--pill' : `audio-btn--${size}`;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      className={`audio-btn ${sizeClass} ${muted ? 'audio-btn--muted' : ''}`}
    >
      <Volume2 size={iconSize} />
      {label && <span>{label}</span>}
    </button>
  );
}

export function ProgressBar({ value = 0, variant = 'default', trackVariant = 'default' }) {
  const clamped = Math.max(0, Math.min(100, value));
  const trackClass =
    trackVariant === 'hero'
      ? 'progress-track progress-track--hero'
      : trackVariant === 'thick'
        ? 'progress-track progress-track--thick'
        : 'progress-track';

  const fillClass =
    variant === 'default' ? 'progress-fill' : `progress-fill progress-fill--${variant}`;

  return (
    <div
      className={trackClass}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={fillClass} style={{ width: `${clamped}%` }}>
        {clamped > 0 && <span key={clamped} className="progress-fill__glint" aria-hidden="true" />}
      </div>
    </div>
  );
}

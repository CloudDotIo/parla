import { AlertCircle, Loader2 } from 'lucide-react';

export function StateMessage({ type = 'loading', title, message }) {
  return (
    <div className="state-center animate-enter">
      {type === 'loading' && <Loader2 className="animate-spin" size={36} style={{ color: 'var(--accent)' }} />}
      {type === 'error' && <AlertCircle size={38} style={{ color: 'var(--danger)' }} />}
      {title && <h3 className="state-center__title">{title}</h3>}
      {message && <p className="state-center__text">{message}</p>}
    </div>
  );
}

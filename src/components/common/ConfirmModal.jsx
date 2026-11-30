import { createPortal } from 'react-dom';

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Bestätigen',
  cancelLabel = 'Abbrechen',
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="modal-backdrop animate-enter" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">{title}</h3>
        <p className="modal-desc">{description}</p>
        <div className="modal-actions">
          <button type="button" onClick={onCancel} className="btn btn--secondary btn--sm">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`btn btn--sm ${danger ? 'btn--danger' : 'btn--primary'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

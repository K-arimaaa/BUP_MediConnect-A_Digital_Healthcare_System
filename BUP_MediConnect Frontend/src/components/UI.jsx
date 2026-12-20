import React from 'react';

export const PageTitle = ({ eyebrow, title, subtitle, actions }) => (
  <div className="page-head">
    <div>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </div>
);

export const StatCard = ({ icon, label, value, meta, trend }) => (
  <div className="stat-card">
    <div className="stat-icon">
      <i className={`bi ${icon}`} />
    </div>
    <div className="stat-copy">
      <span>{label}</span>
      <strong>{value}</strong>
      {meta && <small className={trend ? 'positive' : ''}>{meta}</small>}
    </div>
  </div>
);

export const Empty = ({ icon = 'bi-inbox', title = 'Nothing here yet', text = 'There is no data to display.' }) => (
  <div className="empty">
    <i className={`bi ${icon}`} />
    <h3>{title}</h3>
    <p>{text}</p>
  </div>
);

export const Status = ({ children }) => {
  const val = String(children || '').toLowerCase().replace(/\s+/g, '-');
  return <span className={`status status-${val}`}>{children}</span>;
};

export const Modal = ({ open, onClose, title, children, footer, maxWidth }) => {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" style={maxWidth ? { maxWidth } : undefined}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close modal">
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
};

export const ConfirmModal = ({ open, onClose, onConfirm, title = 'Confirm Action', message, confirmText = 'Confirm', confirmVariant = 'danger' }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    footer={
      <>
        <button className="btn-light" onClick={onClose}>Cancel</button>
        <button
          className={confirmVariant === 'danger' ? 'btn-light danger' : 'btn-primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmText}
        </button>
      </>
    }
  >
    <p style={{ margin: 0, color: 'var(--ink)', fontSize: 13, lineHeight: 1.6 }}>{message}</p>
  </Modal>
);

export const Field = ({ label, error, ...props }) => (
  <label className="field">
    {label && <span>{label}</span>}
    <input {...props} />
    {error && <small className="error">{error}</small>}
  </label>
);

export const Select = ({ label, children, error, ...props }) => (
  <label className="field">
    {label && <span>{label}</span>}
    <select {...props}>{children}</select>
    {error && <small className="error">{error}</small>}
  </label>
);

export const Textarea = ({ label, error, ...props }) => (
  <label className="field">
    {label && <span>{label}</span>}
    <textarea {...props} />
    {error && <small className="error">{error}</small>}
  </label>
);

export const BackendBadge = ({ connected }) => (
  <div className={`backend-badge ${connected ? 'connected' : 'standalone'}`} title={connected ? 'Connected to Flask REST API' : 'Running in standalone browser demo mode with localStorage persistence'}>
    <i className={`bi ${connected ? 'bi-hdd-network-fill' : 'bi-hdd'}`} />
    <span>{connected ? 'Live Backend API' : 'Standalone Demo Mode (Storage)'}</span>
  </div>
);

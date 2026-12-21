import { useEffect, useRef, useState } from 'react';
import { api, uploadToSignedUrl } from './api.js';
import { processImage, formatBytes } from './image.js';
import { IconClose, IconImage, IconPlus } from './icons.jsx';

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="cwd-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`cwd-modal${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="cwd-modal-head">
          <h2>{title}</h2>
          <button type="button" className="cwd-icon-btn" aria-label="Close" onClick={onClose}>
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, danger, busy, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="cwd-modal-body">{body}</div>
      <div className="cwd-modal-foot">
        <button type="button" className="cwd-btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className={`cwd-btn ${danger ? 'is-danger' : 'is-primary'}`} disabled={busy} onClick={onConfirm}>
          {busy ? 'Working...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function MessageDialog({ title, items, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="cwd-modal-body">
        <ul className="cwd-list">
          {items.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>
      <div className="cwd-modal-foot">
        <button type="button" className="cwd-btn is-primary" onClick={onClose}>
          Got it
        </button>
      </div>
    </Modal>
  );
}

export function ImageDialog({ target, onSave, onClose }) {
  const { value } = target;
  const [processed, setProcessed] = useState(null); // { blob, url, width, height, originalSize }
  const [alt, setAlt] = useState(value.alt ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hasImage = Boolean(processed || value.src);

  useEffect(() => () => processed && URL.revokeObjectURL(processed.url), [processed]);

  async function choose(file) {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const result = await processImage(file);
      setProcessed({ ...result, url: URL.createObjectURL(result.blob) });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setError('');
    if (hasImage && !alt.trim() && !target.decorative) {
      setError('Please describe the picture in a few words.');
      return;
    }
    setBusy(true);
    try {
      if (!processed) {
        onSave({ src: value.src, alt: alt.trim() });
        return;
      }
      const res = await api.uploadUrl('image/webp', processed.blob.size);
      if (!res.ok) throw new Error(res.json.error || 'We could not start the upload.');
      await uploadToSignedUrl(res.json, processed.blob);
      onSave({ src: res.json.publicUrl, alt: alt.trim() });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Change image" onClose={onClose}>
      <div className="cwd-modal-body">
        <div className="cwd-image-preview">
          {hasImage ? <img src={processed?.url ?? value.src} alt="" /> : <span>No picture yet</span>}
        </div>

        <label className="cwd-btn cwd-file">
          <IconImage />
          {hasImage ? 'Choose a different picture' : 'Choose a picture'}
          <input type="file" accept="image/*" onChange={(e) => choose(e.target.files?.[0])} disabled={busy} />
        </label>

        {processed && (
          <p className="cwd-note">
            Shrunk to {processed.width} x {processed.height}, {formatBytes(processed.blob.size)} (was {formatBytes(processed.originalSize)}).
          </p>
        )}

        <label className="cwd-label" htmlFor="cwd-alt">
          Describe this picture
        </label>
        <input
          id="cwd-alt"
          className="cwd-input"
          type="text"
          value={alt}
          maxLength={200}
          placeholder="For example: A woman presenting her brand to a client"
          onChange={(e) => setAlt(e.target.value)}
        />
        <p className="cwd-note">This helps people using screen readers, and it helps search engines understand the picture.</p>

        {error && (
          <p className="cwd-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="cwd-modal-foot">
        <button type="button" className="cwd-btn" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="cwd-btn is-primary" onClick={save} disabled={busy || !hasImage}>
          {busy ? 'Working...' : 'Use this picture'}
        </button>
      </div>
    </Modal>
  );
}

export function AddSectionDialog({ registry, config, blocks, onPick, onClose }) {
  const options = config.enabledBlocks
    .filter((type) => registry[type]?.addable)
    .map((type) => {
      const def = registry[type];
      const used = blocks.filter((b) => b.type === type).length;
      return { type, def, full: Boolean(def.maxCopies) && used >= def.maxCopies };
    });

  return (
    <Modal title="Add a section" onClose={onClose}>
      <div className="cwd-modal-body">
        <p className="cwd-note">New sections arrive in your site's own look. Pick one, then change the words and pictures.</p>
        <ul className="cwd-choices">
          {options.map(({ type, def, full }) => (
            <li key={type}>
              <button type="button" className="cwd-choice" disabled={full} onClick={() => onPick(type)}>
                <span className="cwd-choice-icon">
                  <IconPlus />
                </span>
                <span>
                  <strong>{def.label}</strong>
                  <small>{full ? 'Already on this page' : def.description}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

const formatWhen = (iso) =>
  new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export function HistoryDialog({ pageId, onRestore, onClose }) {
  const [versions, setVersions] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.versions(pageId).then((res) => (res.ok ? setVersions(res.json.versions) : setError(res.json.error || 'Could not load history.')));
  }, [pageId]);

  return (
    <Modal title="Version history" onClose={onClose} wide>
      <div className="cwd-modal-body">
        <p className="cwd-note">Every time you publish, a copy is saved. The last 20 are kept. Restoring one makes it live right away.</p>
        {error && <p className="cwd-error">{error}</p>}
        {!versions && !error && <p className="cwd-note">Loading...</p>}
        {versions && (
          <ul className="cwd-versions">
            {versions.map((v, i) => (
              <li key={v.versionNo}>
                <div>
                  <strong>{formatWhen(v.createdAt)}</strong>
                  <small>{v.note || 'Published'}</small>
                </div>
                {i === 0 ? (
                  <span className="cwd-pill">Live now</span>
                ) : (
                  <button type="button" className="cwd-btn" onClick={() => onRestore(v)}>
                    Restore
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

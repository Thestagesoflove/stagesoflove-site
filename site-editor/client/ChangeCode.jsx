// Choosing your own password: a full page right after the first sign-in with the
// starter code, and a dialog afterwards from "Change password" in the panel.

import { useState } from 'react';
import { api } from './api.js';
import { brandVars } from './brand.js';
import { Modal } from './dialogs.jsx';

function ChangeCodeForm({ initialCurrent = '', onDone, onCancel, siteName }) {
  const askCurrent = !initialCurrent;
  const [current, setCurrent] = useState(initialCurrent);
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const type = show ? 'text' : 'password';

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (next !== again) {
      setError('The two passwords are not the same. Please type them again.');
      return;
    }
    setBusy(true);
    const res = await api.changeCode(current, next);
    if (res.ok) {
      onDone();
    } else {
      setError(res.json.error || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} method="post" autoComplete="on">
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={siteName}
        readOnly
        tabIndex={-1}
        aria-hidden="true"
        className="cwd-visually-hidden"
      />

      {askCurrent && (
        <>
          <label className="cwd-label" htmlFor="cwd-current">
            Your current code or password
          </label>
          <input
            id="cwd-current"
            className="cwd-input"
            type={type}
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoFocus
          />
        </>
      )}

      <label className="cwd-label" htmlFor="cwd-new">
        New password
      </label>
      <input
        id="cwd-new"
        name="password"
        className="cwd-input"
        type={type}
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        autoFocus={!askCurrent}
      />
      <p className="cwd-note">At least 10 characters. A few words together, like purple-teapot-sunrise, is easy to remember and strong.</p>

      <label className="cwd-label" htmlFor="cwd-again">
        Type it again
      </label>
      <input
        id="cwd-again"
        className="cwd-input"
        type={type}
        autoComplete="new-password"
        value={again}
        onChange={(e) => setAgain(e.target.value)}
      />

      <button type="button" className="cwd-btn is-quiet cwd-show" onClick={() => setShow((s) => !s)} aria-pressed={show}>
        {show ? 'Hide password' : 'Show password'}
      </button>

      {error && (
        <p className="cwd-error" role="alert">
          {error}
        </p>
      )}

      <div className="cwd-form-actions">
        {onCancel && (
          <button type="button" className="cwd-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="cwd-btn is-primary" disabled={busy || !next || !again || (askCurrent && !current)}>
          {busy ? 'Saving...' : 'Save my password'}
        </button>
      </div>
    </form>
  );
}

// Shown once, straight after the first sign-in with the starter code.
export function ChangeCodePage({ config, initialCurrent, onDone, onSignedOut }) {
  return (
    <div className="cwd-editor cwd-login" style={brandVars(config)}>
      <main className="cwd-login-card">
        <img className="cwd-login-logo" src={config.brand.logo} alt={config.brand.name} />
        <h1>Choose your own password</h1>
        <p className="cwd-note" style={{ textAlign: 'center', marginTop: 0 }}>
          The code we sent you was only to get started. Pick a password only you know. Your browser will offer to save it.
        </p>
        <ChangeCodeForm initialCurrent={initialCurrent} siteName={config.siteName} onDone={onDone} />
        <button
          type="button"
          className="cwd-btn is-quiet is-block"
          onClick={async () => {
            await api.logout();
            onSignedOut();
          }}
        >
          Sign out
        </button>
      </main>
    </div>
  );
}

export function ChangeCodeDialog({ onClose, onDone, siteName = '' }) {
  return (
    <Modal title="Change your password" onClose={onClose}>
      <div className="cwd-modal-body">
        <ChangeCodeForm siteName={siteName} onDone={onDone} onCancel={onClose} />
      </div>
    </Modal>
  );
}

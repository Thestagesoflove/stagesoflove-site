import { useState } from 'react';
import { api } from './api.js';
import { brandVars } from './brand.js';
import PoweredBy from './PoweredBy.jsx';

export default function LoginPage({ config, onSignedIn }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError('');
    const res = await api.login(code);
    if (res.ok) {
      onSignedIn(code);
    } else {
      setError(res.json.error || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="cwd-editor cwd-login" style={brandVars(config)}>
      <main className="cwd-login-card">
        <img className="cwd-login-logo" src={config.brand.logo} alt={config.brand.name} />
        <h1>Sign in to edit your site</h1>
        <form onSubmit={submit} method="post" autoComplete="on">
          {/* Lets Chrome, Safari, and password managers offer to save and fill the code. */}
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={config.siteName}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="cwd-visually-hidden"
          />
          <label className="cwd-label" htmlFor="cwd-code">
            Access code
          </label>
          <input
            id="cwd-code"
            name="password"
            className="cwd-input cwd-code-input"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="XXXX-XXXX-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus
          />
          <button type="button" className="cwd-btn is-quiet cwd-show" onClick={() => setShow((s) => !s)} aria-pressed={show}>
            {show ? 'Hide code' : 'Show code'}
          </button>
          {error && (
            <p className="cwd-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="cwd-btn is-primary is-block" disabled={busy || !code.trim()}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </main>
      {config.poweredBy?.login && (
        <footer className="cwd-login-foot">
          <PoweredBy config={config} />
        </footer>
      )}
    </div>
  );
}

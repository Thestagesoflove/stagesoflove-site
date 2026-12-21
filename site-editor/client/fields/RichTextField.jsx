// A small rich-text box for the settings panel: bold, italic, and links only.
// Whatever is typed or pasted is run through the sanitizer first.

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { sanitizeRich } from '../sanitize.js';
import { safeHref } from '../../shared/allowlist.js';
import { IconBold, IconItalic, IconLink } from '../icons.jsx';

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function RichTextField({ field, label, value, onChange }) {
  const id = useId();
  const box = useRef(null);
  const savedRange = useRef(null);
  const [count, setCount] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState('https://');
  const [hint, setHint] = useState('');

  // Show external changes (restore, switching sections) but never rewrite the
  // box while the person is typing in it.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || document.activeElement === el) return;
    const clean = sanitizeRich(value ?? '');
    if (el.innerHTML !== clean) el.innerHTML = clean;
    setCount(el.textContent.length);
  }, [value]);

  const commit = () => {
    const el = box.current;
    setCount(el.textContent.length);
    onChange(sanitizeRich(el.innerHTML));
  };

  const run = (command) => {
    box.current.focus();
    document.execCommand(command);
    setHint('');
  };

  const startLink = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount || !box.current.contains(sel.anchorNode)) {
      setHint('Select the words you want to turn into a link first.');
      return;
    }
    savedRange.current = sel.getRangeAt(0).cloneRange();
    setUrl('https://');
    setLinkOpen(true);
    setHint('');
  };

  const applyLink = () => {
    const href = safeHref(url);
    if (!href) {
      setHint('Enter a web address starting with https://, an email, or a page like /pricing.');
      return;
    }
    box.current.focus();
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange.current);
    document.execCommand('createLink', false, href);
    setLinkOpen(false);
    commit();
  };

  const over = field.max && count > field.max;

  return (
    <div className="cwd-field-row">
      <label htmlFor={id}>{label}</label>

      <div className="cwd-rich">
        <div className="cwd-rich-bar">
          <button type="button" aria-label="Bold" onMouseDown={(e) => e.preventDefault()} onClick={() => run('bold')}>
            <IconBold />
          </button>
          <button type="button" aria-label="Italic" onMouseDown={(e) => e.preventDefault()} onClick={() => run('italic')}>
            <IconItalic />
          </button>
          <button type="button" aria-label="Add a link" onMouseDown={(e) => e.preventDefault()} onClick={startLink}>
            <IconLink />
          </button>
          <button type="button" className="is-text" onMouseDown={(e) => e.preventDefault()} onClick={() => run('unlink')}>
            Unlink
          </button>
        </div>

        {linkOpen && (
          <div className="cwd-rich-link">
            <input
              className="cwd-input"
              type="text"
              aria-label="Link address"
              value={url}
              autoFocus
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyLink()}
            />
            <button type="button" className="cwd-btn is-primary" onClick={applyLink}>
              Apply
            </button>
            <button type="button" className="cwd-btn" onClick={() => setLinkOpen(false)}>
              Cancel
            </button>
          </div>
        )}

        <div
          id={id}
          ref={box}
          className="cwd-rich-box"
          contentEditable
          suppressContentEditableWarning
          spellCheck
          role="textbox"
          aria-multiline="true"
          onInput={commit}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              document.execCommand('insertLineBreak');
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const html = e.clipboardData.getData('text/html');
            const text = e.clipboardData.getData('text/plain');
            document.execCommand('insertHTML', false, html ? sanitizeRich(html) : escapeHtml(text).replace(/\n/g, '<br>'));
          }}
          onDrop={(e) => e.preventDefault()}
        />
      </div>

      {hint && <p className="cwd-error-inline">{hint}</p>}
      {field.max && (
        <span className={`cwd-count${over ? ' is-over' : ''}`}>
          {count} of {field.max}
        </span>
      )}
      {field.help && <p className="cwd-help">{field.help}</p>}
    </div>
  );
}

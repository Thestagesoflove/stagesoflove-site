// The side panel: page selector, section list or one section's settings, and
// the Publish / History / mobile controls. On phones it is a bottom drawer.

import { useState } from 'react';
import SectionList from './SectionList.jsx';
import SectionSettings from './SectionSettings.jsx';
import PoweredBy from './PoweredBy.jsx';
import { IconHistory, IconPhone, IconExternal, IconSidebar, IconUndo, IconRedo } from './icons.jsx';

const STATUS = {
  saving: 'Saving...',
  unsaved: 'Unsaved changes',
  error: 'Could not save. We will keep trying.',
};

function statusText(doc) {
  if (STATUS[doc.saveState]) return STATUS[doc.saveState];
  return doc.unpublished ? 'Draft saved. Not published yet.' : 'Everything is published.';
}

export default function Panel({
  config,
  pages,
  state,
  doc,
  registry,
  dispatch,
  hoveredId,
  onHover,
  mobile,
  onToggleMobile,
  publishing,
  onPublish,
  onHistory,
  onAdd,
  onRemove,
  onSignOut,
  onChangePassword,
  ctx,
  drawerOpen,
  onDrawer,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const selected = doc.page.blocks.find((b) => b.id === state.selectedId);
  const dirty = Object.entries(state.docs).filter(([, d]) => d.unpublished).map(([id]) => id);

  if (collapsed) {
    return (
      <aside className="cwd-panel is-collapsed" aria-label="Site editor">
        <button type="button" className="cwd-icon-btn" aria-label="Open the editing panel" onClick={() => setCollapsed(false)}>
          <IconSidebar />
        </button>
      </aside>
    );
  }

  return (
    <aside className={`cwd-panel${drawerOpen ? ' is-open' : ''}`} aria-label="Site editor">
      <button type="button" className="cwd-drawer-handle" aria-label={drawerOpen ? 'Close the editing panel' : 'Open the editing panel'} aria-expanded={drawerOpen} onClick={() => onDrawer(!drawerOpen)}>
        <span />
      </button>

      <header className="cwd-panel-top">
        <div className="cwd-panel-brand">
          <img className="cwd-bar-logo" src={config.brand.logo} alt={config.brand.name} />
          <button type="button" className="cwd-icon-btn cwd-collapse" aria-label="Collapse the editing panel" onClick={() => setCollapsed(true)}>
            <IconSidebar />
          </button>
        </div>
        <div className={`cwd-status is-${doc.saveState}`} role="status" aria-live="polite">
          {statusText(doc)}
        </div>
        <div className="cwd-panel-actions">
          <button type="button" className="cwd-btn is-primary" disabled={publishing || (!doc.unpublished && doc.saveState === 'saved')} onClick={onPublish}>
            {publishing ? 'Publishing...' : 'Publish'}
          </button>
          <button type="button" className="cwd-btn" disabled={!doc.past?.length} onClick={() => dispatch({ type: 'undo' })} aria-label="Undo your last change">
            <IconUndo /> <span>Undo</span>
          </button>
          <button type="button" className="cwd-btn" disabled={!doc.future?.length} onClick={() => dispatch({ type: 'redo' })} aria-label="Redo">
            <IconRedo /> <span>Redo</span>
          </button>
          <button type="button" className="cwd-btn" onClick={onHistory}>
            <IconHistory /> <span>Restore previous</span>
          </button>
          <button type="button" className="cwd-btn" aria-pressed={mobile} aria-label="Preview as mobile" onClick={onToggleMobile}>
            <IconPhone /> <span>Mobile</span>
          </button>
        </div>
      </header>

      <div className="cwd-panel-body">
        {!selected && (
          <div className="cwd-page-select">
            <label htmlFor="cwd-page">Page</label>
            <select id="cwd-page" className="cwd-input" value={state.current} onChange={(e) => dispatch({ type: 'switchPage', pageId: e.target.value })}>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                  {dirty.includes(p.id) ? ' (unpublished changes)' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {selected ? (
          <SectionSettings block={selected} def={registry[selected.type]} dispatch={dispatch} ctx={ctx} />
        ) : (
          <SectionList
            blocks={doc.page.blocks}
            registry={registry}
            selectedId={state.selectedId}
            hoveredId={hoveredId}
            dispatch={dispatch}
            onAdd={onAdd}
            onRemove={onRemove}
            onHover={onHover}
          />
        )}
      </div>

      <footer className="cwd-panel-foot">
        <a className="cwd-btn is-quiet" href="/" target="_blank" rel="noopener">
          <IconExternal /> <span>View live site</span>
        </a>
        <button type="button" className="cwd-btn is-quiet" onClick={onChangePassword}>
          Change password
        </button>
        <button type="button" className="cwd-btn is-quiet" onClick={onSignOut}>
          Sign out
        </button>
        {config.poweredBy?.toolbar && <PoweredBy config={config} className="cwd-bar-powered" />}
      </footer>
    </aside>
  );
}

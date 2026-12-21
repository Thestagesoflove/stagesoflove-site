// The editor: sign-in gate, then a side panel beside a live preview of the site.
// Lazy-loaded; visitors never download any of this.

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import './editor.css';
import LoginPage from './LoginPage.jsx';
import Panel from './Panel.jsx';
import { PreviewHost } from './Preview.jsx';
import { ImageDialog, ConfirmDialog, MessageDialog, AddSectionDialog, HistoryDialog } from './dialogs.jsx';
import { ChangeCodePage, ChangeCodeDialog } from './ChangeCode.jsx';
import { api } from './api.js';
import { brandVars } from './brand.js';
import { clientSanitize } from './sanitize.js';
import { initialState, makeReducer, currentDoc } from './store.js';
import { validatePage } from '../shared/validate.js';
import { safeHref } from '../shared/allowlist.js';

function useNoindex() {
  useEffect(() => {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    const title = document.title;
    document.title = 'Edit your site';
    return () => {
      robots.remove();
      document.title = title;
    };
  }, []);
}

// Collects every button/link address so a typo is caught before publishing.
function collectLinks(fields, data, out) {
  for (const [key, field] of Object.entries(fields)) {
    const value = data?.[key];
    if (field.type === 'link' && value?.href) out.push({ label: value.label, href: value.href });
    else if (field.type === 'group') collectLinks(field.fields, value, out);
    else if (field.type === 'list' && Array.isArray(value)) {
      for (const item of value) {
        if (field.item.type === 'group') collectLinks(field.item.fields, item, out);
        else if (field.item.type === 'link' && item?.href) out.push({ label: item.label, href: item.href });
      }
    }
  }
}

function problemsBefore(page, registry, mediaBaseUrl, defaultsPage) {
  const { errors } = validatePage(page, registry, { sanitize: clientSanitize, mediaBaseUrl }, 'publish', defaultsPage);
  const links = [];
  for (const block of page.blocks) collectLinks(registry[block.type].fields, block.data, links);
  for (const l of links) {
    if (!safeHref(l.href)) errors.push(`The button "${l.label}" goes to an address that will not work: ${l.href}`);
  }
  return errors;
}

export default function EditorApp(props) {
  const { config } = props;
  const [auth, setAuth] = useState('checking');
  const [mediaBaseUrl, setMediaBaseUrl] = useState('');
  const [mustChange, setMustChange] = useState(false);
  const [starterCode, setStarterCode] = useState('');
  useNoindex();

  useEffect(() => {
    api
      .session()
      .then((res) => {
        setMediaBaseUrl(res.json.mediaBaseUrl ?? '');
        setMustChange(Boolean(res.json.mustChange));
        setAuth(res.json.authenticated ? 'in' : 'out');
      })
      .catch(() => setAuth('out'));
  }, []);

  if (auth === 'checking') {
    return (
      <div className="cwd-editor cwd-splash" style={brandVars(config)}>
        Loading...
      </div>
    );
  }
  if (auth === 'out') {
    return (
      <LoginPage
        config={config}
        onSignedIn={async (code) => {
          const res = await api.session();
          setMediaBaseUrl(res.json.mediaBaseUrl ?? '');
          setMustChange(Boolean(res.json.mustChange));
          setStarterCode(code ?? '');
          setAuth('in');
        }}
      />
    );
  }
  if (mustChange) {
    return (
      <ChangeCodePage
        config={config}
        initialCurrent={starterCode}
        onDone={() => setMustChange(false)}
        onSignedOut={() => setAuth('out')}
      />
    );
  }
  return <Editor {...props} mediaBaseUrl={mediaBaseUrl} onSignedOut={() => setAuth('out')} />;
}

function Editor({ config, registry, pageDefaults, pages, icons, mediaBaseUrl, onSignedOut }) {
  const reducer = useMemo(() => makeReducer(registry), [registry]);
  const [state, dispatch] = useReducer(reducer, { ...initialState, current: pages[0].id });
  const stateRef = useRef(state);
  stateRef.current = state;
  const doc = currentDoc(state);
  const pageId = state.current;

  const [loadError, setLoadError] = useState('');
  const [mobile, setMobile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState('');
  const [publishing, setPublishing] = useState(false);
  const savers = useRef({});

  const deps = useMemo(() => ({ sanitize: clientSanitize, mediaBaseUrl }), [mediaBaseUrl]);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast((t) => (t === message ? '' : t)), 4500);
  }, []);

  // ---- load a page's working draft the first time it is opened ----
  useEffect(() => {
    if (stateRef.current.docs[pageId]?.page) return;
    api.getDraft(pageId).then((res) => {
      if (res.status === 401) return onSignedOut();
      if (!res.ok) return setLoadError(res.json.error || 'We could not load your site.');
      const { page } = validatePage(res.json.page, registry, deps, 'draft', pageDefaults[pageId]);
      dispatch({ type: 'load', pageId, page, unpublished: res.json.unpublished, publishedVersion: res.json.publishedVersion });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  // The header and footer show on every page, so their draft is always loaded for the preview.
  useEffect(() => {
    if (!pageDefaults.site || stateRef.current.docs.site?.page) return;
    api.getDraft('site').then((res) => {
      if (!res.ok || stateRef.current.docs.site?.page) return;
      const { page } = validatePage(res.json.page, registry, deps, 'draft', pageDefaults.site);
      dispatch({ type: 'load', pageId: 'site', page, unpublished: res.json.unpublished, publishedVersion: res.json.publishedVersion });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- autosave: debounced, one request at a time per page, retried on failure ----
  const flush = useCallback(
    (id) => {
      const s = (savers.current[id] ??= { inflight: null });
      if (s.inflight) return s.inflight;
      s.inflight = (async () => {
        const rev = stateRef.current.docs[id].rev;
        dispatch({ type: 'saveState', pageId: id, value: 'saving' });
        let res;
        try {
          res = await api.saveDraft(id, stateRef.current.docs[id].page);
        } catch {
          res = { ok: false, status: 0, json: {} };
        }
        s.inflight = null;
        if (res.status === 401) return onSignedOut();
        if (!res.ok) {
          dispatch({ type: 'saveState', pageId: id, value: 'error' });
          setTimeout(() => flush(id), 5000);
          return;
        }
        if (stateRef.current.docs[id].rev !== rev) {
          dispatch({ type: 'saveState', pageId: id, value: 'unsaved' });
          setTimeout(() => flush(id), 300);
        } else {
          dispatch({ type: 'saveState', pageId: id, value: 'saved' });
        }
      })();
      return s.inflight;
    },
    [onSignedOut]
  );

  useEffect(() => {
    if (doc.saveState !== 'unsaved') return;
    const t = setTimeout(() => flush(pageId), 1200);
    return () => clearTimeout(t);
  }, [doc.rev, doc.saveState, pageId, flush]);

  // ---- Ctrl+Z / Ctrl+Y outside text boxes (inside them the browser undoes typing itself) ----
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); dispatch({ type: 'undo' }); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); dispatch({ type: 'redo' }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  // ---- leaving with unsaved work ----
  const anyUnsaved = Object.values(state.docs).some((d) => d.saveState !== 'saved');
  useEffect(() => {
    if (!anyUnsaved) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [anyUnsaved]);

  // ---- actions ----
  const publish = useCallback(() => {
    const problems = problemsBefore(stateRef.current.docs[pageId].page, registry, mediaBaseUrl, pageDefaults[pageId]);
    if (problems.length) {
      setDialog({ type: 'message', title: 'A few things need attention first', items: problems });
      return;
    }
    setDialog({
      type: 'confirm',
      title: 'Publish your changes?',
      body: 'Your changes will go live on your website right away. You can always go back to an earlier version with Restore previous.',
      confirmLabel: 'Publish',
      onConfirm: async () => {
        setPublishing(true);
        let res;
        try {
          res = await api.publish(pageId, stateRef.current.docs[pageId].page);
        } catch {
          res = { ok: false, status: 0, json: { error: 'We could not reach the server. Please try again.' } };
        }
        setPublishing(false);
        if (res.status === 401) return onSignedOut();
        if (!res.ok) {
          setDialog({ type: 'message', title: 'Not published yet', items: res.json.errors ?? [res.json.error || 'Something went wrong.'] });
          return;
        }
        dispatch({ type: 'published', pageId, versionNo: res.json.versionNo });
        setDialog(null);
        showToast('Published. Your changes are live.');
      },
    });
  }, [registry, mediaBaseUrl, pageDefaults, pageId, onSignedOut, showToast]);

  const restore = useCallback(
    (version) =>
      setDialog({
        type: 'confirm',
        title: 'Restore this version?',
        body: 'This version will go live right away, and the version you have now stays in the list in case you change your mind.',
        confirmLabel: 'Restore',
        onConfirm: async () => {
          const res = await api.restore(pageId, version.versionNo);
          if (res.status === 401) return onSignedOut();
          if (!res.ok) {
            setDialog({ type: 'message', title: 'Could not restore', items: [res.json.error || 'Something went wrong.'] });
            return;
          }
          const { page } = validatePage(res.json.page, registry, deps, 'draft', pageDefaults[pageId]);
          dispatch({ type: 'load', pageId, page, unpublished: false, publishedVersion: res.json.versionNo });
          setDialog(null);
          showToast('Restored. That version is live now.');
        },
      }),
    [pageId, registry, deps, pageDefaults, onSignedOut, showToast]
  );

  const select = useCallback((id) => {
    dispatch({ type: 'select', id });
    if (id) setDrawerOpen(true);
  }, []);

  const ctx = useMemo(() => ({ icons, openImage: (target) => setDialog({ type: 'image', target }) }), [icons]);

  const confirmRemove = useCallback(
    (block) =>
      setDialog({
        type: 'confirm',
        title: 'Remove this section?',
        body: 'It will be taken off your page. Anything you published before is still safe in Restore previous.',
        confirmLabel: 'Remove section',
        danger: true,
        onConfirm: () => {
          dispatch({ type: 'removeBlock', id: block.id });
          setDialog(null);
        },
      }),
    []
  );

  const signOut = async () => {
    if (anyUnsaved && !window.confirm('You have changes that are still saving. Sign out anyway?')) return;
    await api.logout();
    onSignedOut();
  };

  if (loadError) {
    return (
      <div className="cwd-editor cwd-splash" style={brandVars(config)}>
        <p>{loadError}</p>
        <button type="button" className="cwd-btn is-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!doc.page) {
    return (
      <div className="cwd-editor cwd-splash" style={brandVars(config)}>
        Loading your site...
      </div>
    );
  }

  return (
    <div className="cwd-editor cwd-shell" style={brandVars(config)}>
      <Panel
        config={config}
        pages={pages}
        state={state}
        doc={doc}
        registry={registry}
        dispatch={dispatch}
        hoveredId={hoveredId}
        onHover={setHoveredId}
        mobile={mobile}
        onToggleMobile={() => setMobile((m) => !m)}
        publishing={publishing}
        onPublish={publish}
        onHistory={() => setDialog({ type: 'history' })}
        onAdd={() => setDialog({ type: 'add' })}
        onRemove={confirmRemove}
        onSignOut={signOut}
        onChangePassword={() => setDialog({ type: 'password' })}
        ctx={ctx}
        drawerOpen={drawerOpen}
        onDrawer={setDrawerOpen}
      />

      <main className="cwd-stage">
        <PreviewHost
          pageId={pageId}
          page={pageId === 'site' ? pageDefaults.home : doc.page}
          site={pageId === 'site' ? doc.page : (state.docs.site?.page ?? null)}
          selectedId={state.selectedId}
          hoveredId={hoveredId}
          onSelect={select}
          onHover={setHoveredId}
          mobile={mobile}
          mediaBaseUrl={mediaBaseUrl}
        />
      </main>

      {dialog?.type === 'image' && (
        <ImageDialog
          target={dialog.target}
          onClose={() => setDialog(null)}
          onSave={(image) => {
            dialog.target.onSave(image);
            setDialog(null);
          }}
        />
      )}
      {dialog?.type === 'add' && (
        <AddSectionDialog
          registry={registry}
          config={config}
          blocks={doc.page.blocks}
          onPick={(type) => {
            dispatch({ type: 'addBlock', blockType: type, afterId: state.selectedId });
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'password' && (
        <ChangeCodeDialog
          siteName={config.siteName}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            showToast('Your password has been changed.');
          }}
        />
      )}
      {dialog?.type === 'history' && <HistoryDialog pageId={pageId} onRestore={restore} onClose={() => setDialog(null)} />}
      {dialog?.type === 'confirm' && (
        <ConfirmDialog
          title={dialog.title}
          body={dialog.body}
          confirmLabel={dialog.confirmLabel}
          danger={dialog.danger}
          busy={publishing}
          onConfirm={dialog.onConfirm}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'message' && <MessageDialog title={dialog.title} items={dialog.items} onClose={() => setDialog(null)} />}

      {toast && (
        <div className="cwd-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

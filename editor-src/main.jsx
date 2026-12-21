import { createRoot } from 'react-dom/client';
import EditorApp from '../site-editor/client/EditorApp.jsx';
import config from '../editor-content/config.js';
import { blockSchemas } from '../editor-content/registry.js';
import { pageDefaults } from '../editor-content/pageDefaults.js';
import { editablePages } from '../editor-content/pages.js';

createRoot(document.getElementById('root')).render(
  <EditorApp config={config} registry={blockSchemas} pageDefaults={pageDefaults} pages={editablePages.map((p) => ({ ...p, title: p.label }))} icons={{}} />
);

// Nothing secret lives here. The access code is stored only as a hash in the database.
import { editablePages } from './pages.js';

export default {
  siteId: 'stages-of-love',
  siteName: 'The Stages of Love',
  pages: editablePages.map((p) => p.id),
  brand: { name: 'The Stages of Love', accent: '#A64740', logo: '/assets/logo-icon.png' },
  poweredBy: { name: 'Creatively We Design', url: 'https://creativelywedesign.com', footer: true, toolbar: true, login: true },
  // Thomas edits what is on his pages; he does not add new section types.
  enabledBlocks: [],
};

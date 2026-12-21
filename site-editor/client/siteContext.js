import { createContext } from 'react';

// While the editor previews a draft, the header and footer take their content
// from here instead of the published site. null for visitors.
export const SiteOverride = createContext(null);

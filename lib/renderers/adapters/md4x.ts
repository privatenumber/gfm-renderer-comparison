// `md4x/napi` is the module Node resolves for bare `md4x`, and unlike the root
// entry, its type declarations include the render functions.
import { renderToHtml } from 'md4x/napi';

import { defineRenderer } from '../define-renderer.ts';

// A Zig port of md4c (separate from md4w), loaded as its prebuilt N-API addon.
// Its dialect is fixed, with no parser flags: GFM plus its own extensions (math,
// ==mark==, MDC components, frontmatter), raw HTML passed through, and soft line
// breaks. `headingIds` stays off because GitHub's /markdown API adds no ids.
export default await defineRenderer({
	name: 'md4x',
	render: markdown => renderToHtml(markdown),
});

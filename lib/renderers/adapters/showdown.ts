import showdown from 'showdown';

import { defineRenderer } from '../define-renderer.ts';

// showdown's own "github" flavor is its closest preset. The overrides undo the
// settings, from the flavor or from showdown's defaults, that GitHub's HTML
// does not match.
const converter = new showdown.Converter();
converter.setFlavor('github');

// GitHub's HTML has no `id` attributes on headings or table headers
converter.setOption('noHeaderId', true);
converter.setOption('tablesHeaderId', false);

// GitHub keeps `...` literal instead of converting it to an ellipsis character
converter.setOption('ellipsis', false);

// GitHub links email addresses as plain text, not as obfuscated entities
converter.setOption('encodeEmails', false);

// The flavor turns soft line breaks into `<br>`; this project keeps soft breaks
// for every renderer (see CONTRIBUTING.md)
converter.setOption('simpleLineBreaks', false);

export default await defineRenderer({
	name: 'showdown',
	render: markdown => converter.makeHtml(markdown),
});

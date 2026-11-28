import { defineRenderer } from '../define-renderer.ts';

// GitHub's actual core engine (native). cmark-gfm is an optional dependency so
// `pnpm install` still succeeds where its addon can't be built, but the
// comparison needs it, so a failed import throws instead of dropping it.
const loadCmark = async () => {
	try {
		return (await import('cmark-gfm')).default;
	} catch (cause) {
		throw new Error('Failed to load the cmark-gfm native addon, which compiles during `pnpm install`. Install a C compiler, then run `pnpm rebuild cmark-gfm`.', { cause });
	}
};

const cmark = await loadCmark();

// Exported so scripts/fetch-gfm-spec.ts selects spec examples with the same options.
export const renderOptions = {
	footnotes: true,
	unsafe: true,
	extensions: {
		table: true,
		strikethrough: true,
		autolink: true,
		tagfilter: true,
		tasklist: true,
	},
};

export default await defineRenderer({
	name: 'cmark-gfm',
	render: markdown => cmark.renderHtmlSync(markdown, renderOptions),
});

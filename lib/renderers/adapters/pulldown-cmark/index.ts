import { loadNativeAddon } from '../../native-addon.ts';

// pulldown-cmark — the official Rust crate, bound directly via a small N-API
// addon (built by `pnpm build:native`). We bind the crate rather than the
// unmaintained npm wrapper so its GFM extensions can be enabled (tables,
// strikethrough, task lists, footnotes).
export default await loadNativeAddon({
	adapterUrl: import.meta.url,
	name: 'pulldown-cmark',
	crate: 'pulldown-cmark',
});

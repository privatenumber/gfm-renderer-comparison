import { loadNativeAddon } from '../../native-addon.ts';

// comrak — the official Rust crate, bound directly via a small N-API addon
// (built by `pnpm build:native`). We bind the crate rather than the unofficial
// WASM wrapper (which trailed stable and was pinned to a pre-release) so a
// stable version + GFM options are used.
export default await loadNativeAddon({
	adapterUrl: import.meta.url,
	name: 'comrak',
	crate: 'comrak',
});

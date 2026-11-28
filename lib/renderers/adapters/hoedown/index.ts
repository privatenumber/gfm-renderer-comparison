import { loadNativeAddon } from '../../native-addon.ts';

// The C hoedown engine. Its bundled V8 binding no longer compiles on modern
// Node, so `pnpm build:native` compiles a minimal N-API binding (`napi.c`)
// against the npm package's C sources into `binding.node` here.
export default await loadNativeAddon({
	adapterUrl: import.meta.url,
	name: 'hoedown',
});

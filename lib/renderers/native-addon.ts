import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { defineRenderer, type Renderer } from './define-renderer.ts';

type NativeAddon = {
	/** The adapter's `import.meta.url`, used to resolve `binding.node` and `Cargo.lock`. */
	adapterUrl: string;
	/** Renderer label (e.g. "markdown-rs"). */
	name: string;
	/**
	 * crates.io package that the version and link resolve to (e.g. "markdown"),
	 * for adapters that bind a Rust crate. Omit for adapters that compile an npm
	 * package's C sources; the version then comes from that npm package (`name`).
	 */
	crate?: string;
};

/**
 * Loads the N-API addon (`binding.node`) that `pnpm build:native` compiles
 * beside a native adapter, and wraps its `render` export as a `Renderer`.
 * Throws when the addon is missing or fails to load.
 */
export const loadNativeAddon = async ({ adapterUrl, name, crate }: NativeAddon): Promise<Renderer> => {
	const binary = fileURLToPath(new URL('./binding.node', adapterUrl));
	let addon: { render: (markdown: string) => string };
	try {
		addon = createRequire(adapterUrl)(binary);
	} catch (cause) {
		const error = new Error(`Failed to load the ${name} native addon (${binary}). Run \`pnpm build:native\` to build it.`, { cause });
		Error.captureStackTrace(error, loadNativeAddon);
		throw error;
	}

	const render = (markdown: string) => addon.render(markdown);
	if (!crate) {
		return defineRenderer({ name, render });
	}

	const lock = await fs.readFile(new URL('./Cargo.lock', adapterUrl), 'utf8');
	const version = lock.match(new RegExp(`name = "${crate}"\\nversion = "([^"]+)"`))?.[1];
	if (!version) {
		throw new Error(`Crate ${crate} is not in ${fileURLToPath(new URL('./Cargo.lock', adapterUrl))}`);
	}

	return defineRenderer({
		name,
		packageName: crate,
		version,
		registry: 'crates',
		render,
	});
};

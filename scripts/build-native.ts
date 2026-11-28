import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import spawn from 'nano-spawn';

/**
 * Builds every native adapter's N-API addon into a gitignored `binding.node`
 * beside its `index.ts`. Runs before every command that loads renderers, so the
 * addons always match their sources: cargo rebuilds only what changed (a no-op
 * build takes well under a second), and hoedown recompiles in about a second.
 *
 * - Rust adapters: every adapter directory with a `Cargo.toml`.
 * - hoedown: the npm package's C engine plus the co-located `napi.c`. The
 *   package's own V8-era binding no longer compiles on modern Node.
 *
 * Supports macOS and Linux.
 */

const adaptersDirectory = fileURLToPath(new URL('../lib/renderers/adapters/', import.meta.url));

// Write to a temporary file, then rename. Overwriting a loaded or code-signed
// binary in place can make macOS kill the next process that loads it.
const install = async (source: string, adapterDirectory: string) => {
	const output = path.join(adapterDirectory, 'binding.node');
	const temporary = `${output}.tmp`;
	await fs.copyFile(source, temporary);
	await fs.rename(temporary, output);
};

type CargoMessage = {
	reason: string;
	target?: { kind: string[] };
	filenames?: string[];
};

const buildCrate = async (adapterDirectory: string) => {
	// JSON messages on stdout report the cdylib path, so the platform-specific
	// file name (lib*.dylib, lib*.so) never needs to be derived here.
	const { stdout } = await spawn(
		'cargo',
		['build', '--release', '--locked', '--message-format=json-render-diagnostics'],
		{ cwd: adapterDirectory, stdout: 'pipe', stderr: 'inherit' },
	);
	const artifact = stdout
		.split('\n')
		.map(line => JSON.parse(line) as CargoMessage)
		.find(message => message.reason === 'compiler-artifact' && message.target?.kind.includes('cdylib'));
	const library = artifact?.filenames?.[0];
	if (!library) {
		throw new Error(`cargo reported no cdylib artifact in ${adapterDirectory}`);
	}
	await install(library, adapterDirectory);
};

const buildHoedown = async () => {
	const adapterDirectory = path.join(adaptersDirectory, 'hoedown');
	const require = createRequire(import.meta.url);
	const sourceDirectory = path.join(path.dirname(require.resolve('hoedown/package.json')), 'src');
	const engineDirectory = path.join(sourceDirectory, 'hoedown');
	const cFiles = (await fs.readdir(engineDirectory))
		.filter(file => file.endsWith('.c'))
		.map(file => path.join(engineDirectory, file));
	const temporary = path.join(adapterDirectory, 'binding.node.tmp');

	await spawn(process.env.CC ?? 'cc', [
		'-O2',
		'-fPIC',
		// N-API symbols resolve from the Node process at load time.
		...(process.platform === 'darwin' ? ['-bundle', '-undefined', 'dynamic_lookup'] : ['-shared']),
		// So `#include "hoedown/..."` resolves.
		`-I${sourceDirectory}`,
		`-I${path.join(process.execPath, '..', '..', 'include', 'node')}`,
		...cFiles,
		path.join(adapterDirectory, 'napi.c'),
		'-o',
		temporary,
	], { stdio: 'inherit' });
	await fs.rename(temporary, path.join(adapterDirectory, 'binding.node'));
};

const entries = await fs.readdir(adaptersDirectory, { withFileTypes: true });
const crateDirectories = await Promise.all(
	entries
		.filter(entry => entry.isDirectory())
		.map(async (entry) => {
			const directory = path.join(adaptersDirectory, entry.name);
			const hasManifest = await fs.access(path.join(directory, 'Cargo.toml')).then(() => true, () => false);
			return hasManifest ? directory : undefined;
		}),
);

// The builds are independent (separate cargo target directories), so run them
// concurrently.
await Promise.all([
	...crateDirectories
		.filter(directory => directory !== undefined)
		.map(buildCrate),
	buildHoedown(),
]);

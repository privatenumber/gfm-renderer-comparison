import fs from 'node:fs/promises';

export type SpecExample = {
	/** Upstream example number, counting every example in spec.txt. */
	example: number;
	section: string;
	/** Extensions named in the example's fence info string. */
	extensions: string[];
	markdown: string;
	html: string;
};

export type ExcludedExample = {
	example: number;
	section: string;
	extensions: string[];
	/**
	 * `disabled`: upstream's test runner skips it.
	 * `extension-dependent`: its expected HTML needs the extensions it does not name to be off.
	 */
	reason: 'disabled' | 'extension-dependent';
};

export type SpecFile = {
	/** The spec.txt URL, pinned to a cmark-gfm tag. */
	source: string;
	examples: SpecExample[];
	excluded: ExcludedExample[];
};

/** Loads the GFM spec examples that `pnpm fetch:gfm-spec` wrote to corpus/spec.json. */
export const loadSpec = async (): Promise<SpecFile> => JSON.parse(
	await fs.readFile(new URL('../corpus/spec.json', import.meta.url), 'utf8'),
);

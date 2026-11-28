import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';

import { writeFileAtomic } from './utils/write-file-atomic.ts';

/**
 * corpus/github-api-hashes.json maps each case id to the sha256 of the markdown
 * that `pnpm fetch:github` sent to the GitHub API for its cached `.html`. A
 * case whose current markdown hashes differently has a stale `.html`.
 */
const manifestUrl = new URL('../corpus/github-api-hashes.json', import.meta.url);

export type GithubApiHashes = Record<string, string>;

/** Hashes the case markdown as sent to the API (`Case.markdown`, trimmed). */
export const hashMarkdown = (markdown: string) => createHash('sha256').update(markdown).digest('hex');

export const readGithubApiHashes = async (): Promise<GithubApiHashes> => {
	try {
		return JSON.parse(await fs.readFile(manifestUrl, 'utf8')) as GithubApiHashes;
	} catch (error) {
		// No manifest yet: every case counts as unfetched.
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
			return {};
		}
		throw error;
	}
};

export const writeGithubApiHashes = async (hashes: GithubApiHashes) => {
	const sorted = Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
	await writeFileAtomic(manifestUrl, `${JSON.stringify(sorted, null, '\t')}\n`);
};

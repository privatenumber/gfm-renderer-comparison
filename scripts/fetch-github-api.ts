import fs from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';

import { loadCases } from '../lib/corpus.ts';
import { hashMarkdown, readGithubApiHashes, writeGithubApiHashes } from '../lib/github-api-hashes.ts';
import { writeFileAtomic } from '../lib/utils/write-file-atomic.ts';

/**
 * Fetches GitHub's rendering of every fixture case via the REST Markdown API
 * (POST /markdown, mode: gfm, no repo context) and caches each as HTML.
 *
 * This is the primary ground truth: it includes GitHub's post-processing and
 * sanitization, as GitHub renders a comment: soft breaks become `<br>` and
 * @mentions are linked. See notes/gfm-renderer-comparison/ground-truth.md.
 *
 * A case is fetched when its `.html` is missing or its markdown changed since
 * the last fetch (tracked in corpus/github-api-hashes.json). Re-run with
 * FORCE=1 to refetch every case.
 */

const renderViaGitHub = async (
	text: string,
	token: string | undefined,
	attempt = 1,
): Promise<string> => {
	const headers: Record<string, string> = {
		'Accept': 'application/vnd.github+json',
		'Content-Type': 'application/json',
		'X-GitHub-Api-Version': '2022-11-28',
		'User-Agent': 'gfm-renderer-comparison',
	};
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}

	const response = await fetch('https://api.github.com/markdown', {
		method: 'POST',
		headers,
		body: JSON.stringify({ text, mode: 'gfm' }),
	});

	if (response.status === 403 || response.status === 429) {
		const reset = Number(response.headers.get('x-ratelimit-reset'));
		const remaining = response.headers.get('x-ratelimit-remaining');
		if (remaining === '0' && reset && attempt <= 1) {
			const waitMs = Math.max(0, reset * 1000 - Date.now()) + 1000;
			console.warn(`Rate limited. Waiting ${Math.round(waitMs / 1000)}s until reset...`);
			await setTimeout(waitMs);
			return renderViaGitHub(text, token, attempt + 1);
		}
	}

	if (!response.ok) {
		throw new Error(`GitHub API ${response.status} ${response.statusText}: ${await response.text()}`);
	}

	return response.text();
};

// Token from the environment (package.json injects it via `gh auth token`).
const token = process.env.GITHUB_TOKEN?.trim();
if (!token) {
	console.warn('No GITHUB_TOKEN found. Using unauthenticated requests (60/hr limit).');
} else {
	console.log('Using authenticated GitHub API requests.');
}

const cases = await loadCases();

// Keep hashes only for cases that still exist.
const caseIds = new Set(cases.map(caseItem => caseItem.id));
const hashes = Object.fromEntries(
	Object.entries(await readGithubApiHashes()).filter(([id]) => caseIds.has(id)),
);

let fetched = 0;
let skipped = 0;

// Sequential on purpose: the GitHub API is rate-limited (renderViaGitHub backs
// off on 429), so these fetches must not be parallelized.
for (const caseItem of cases) {
	const categoryDirectory = new URL(`../corpus/${caseItem.category}/`, import.meta.url);
	const outputPath = new URL(`${caseItem.id}.html`, categoryDirectory);
	const hash = hashMarkdown(caseItem.markdown);
	const cached = hashes[caseItem.id] === hash && await fs.access(outputPath).then(() => true, () => false);
	if (cached && !process.env.FORCE) {
		skipped += 1;
		continue;
	}

	// Drop the case's hash until its new .html is in place. Both files are
	// replaced atomically, and the hash is recorded only after the .html, so an
	// interrupted run never pairs a hash with a partial or mismatched response.
	delete hashes[caseItem.id];
	await fs.mkdir(categoryDirectory, { recursive: true });
	const html = await renderViaGitHub(caseItem.markdown, token);
	await writeFileAtomic(outputPath, html);
	hashes[caseItem.id] = hash;
	await writeGithubApiHashes(hashes);
	fetched += 1;
	process.stdout.write(`\rFetched ${fetched} / ${cases.length} (${caseItem.id})${' '.repeat(20)}`);
	await setTimeout(80);
}

// Also prunes hashes of deleted cases when nothing was fetched.
await writeGithubApiHashes(hashes);

process.stdout.write('\n');
console.log(`Done. Fetched ${fetched}, skipped ${skipped} cached. Output: corpus/<category>/`);

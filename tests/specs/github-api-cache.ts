import { describe, test, expect } from 'manten';

import { loadCases } from '../../lib/corpus.ts';
import { hashMarkdown, readGithubApiHashes } from '../../lib/github-api-hashes.ts';

describe('github-api-cache', () => {
	// A case edited without refetching keeps GitHub's output for the old
	// markdown, so every accuracy score against it would be wrong.
	test('every cached GitHub response matches its case markdown (run `pnpm fetch:github` after editing a case)', async () => {
		const cases = await loadCases();
		const expected = Object.fromEntries(cases.map(caseItem => [caseItem.id, hashMarkdown(caseItem.markdown)]));
		expect(await readGithubApiHashes()).toStrictEqual(expected);
	});
});

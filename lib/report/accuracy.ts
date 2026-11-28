import fs from 'node:fs/promises';

import { table, link } from 'md-pen';

import { renderers, type Renderer } from '../renderers/index.ts';
import { loadCases } from '../corpus.ts';
import { loadSpec } from '../spec.ts';
import { compare } from '../compare.ts';
import { buildBarChart } from './chart.ts';

export type AccuracySummary = {
	apiWinner: string;
	apiWinnerSimilarity: string;
	apiWinnerStructural: string;
	/** Renderers whose API mean is within one case's worth (1 / cases) of the top, best first. */
	apiLeaders: string[];
	specWinner: string;
	specWinnerSimilarity: string;
	/** Renderers whose spec mean is within one example's worth of the top, best first. */
	specLeaders: string[];
};

export type AccuracyReport = {
	/** Number of GitHub-API ground-truth cases compared. */
	total: number;
	/** Number of official GFM-spec examples compared. */
	specTotal: number;
	/** Spec examples left out, by reason (see corpus/spec.json `excluded`). */
	specExcluded: { disabled: number; extensionDependent: number };
	/** QuickChart bar chart (light and dark GitHub theme versions) of API mean similarity, ranked best→worst. */
	apiChart: string;
	/** Markdown table: headline similarity vs the GitHub API. */
	apiTable: string;
	/** Markdown table: API mean similarity broken down per corpus category. */
	apiByCategory: string;
	/** Markdown table: headline similarity vs the GFM spec. */
	specTable: string;
	/** Markdown table: spec mean similarity broken down per GFM extension section. */
	specByExtension: string;
	/** Winner names + headline figures, interpolated into the verdict prose. */
	summary: AccuracySummary;
};

type Sample = {
	markdown: string;
	html: string;
	/** Category (API set) or section (spec set) for the breakdown tables. */
	group: string;
};

type Score = {
	name: string;
	/** Per-case mean similarity: each case is one behavior, whatever its size. */
	mean: number;
	/** Number of cases whose token streams are equal. */
	structural: number;
	groupMeans: Map<string, number>;
};

const pct = (value: number, total: number) => `${((value / total) * 100).toFixed(1)}%`;
const sim = (value: number) => value.toFixed(3);

/**
 * A renderer that throws on an input produced no output for it, so it scores
 * as empty output instead of aborting the whole report. The diffs script uses
 * it too, so the tables and the diffs count the same cases.
 */
export const renderOrEmpty = (renderer: Renderer, markdown: string) => {
	try {
		return renderer.render(markdown);
	} catch {
		return '';
	}
};

/** Scores every renderer against one ground-truth set, best mean first. */
const scoreRenderers = (samples: Sample[]): Score[] => renderers
	.map((renderer) => {
		const groups = new Map<string, { count: number; sum: number }>();
		let sum = 0;
		let structural = 0;
		for (const sample of samples) {
			const result = compare(renderOrEmpty(renderer, sample.markdown), sample.html);
			sum += result.similarity;
			if (result.structural) {
				structural += 1;
			}
			const group = groups.get(sample.group) ?? { count: 0, sum: 0 };
			group.count += 1;
			group.sum += result.similarity;
			groups.set(sample.group, group);
		}
		return {
			name: renderer.name,
			mean: sum / samples.length,
			structural,
			groupMeans: new Map([...groups].map(([name, group]) => [name, group.sum / group.count])),
		};
	})
	.sort((a, b) => b.mean - a.mean);

/**
 * Competition ranks (1, 2, 2, 4) over scores sorted best first: rows whose
 * mean is equal at the displayed precision share a rank.
 */
const rankScores = (scores: Score[]) => {
	const ranks: number[] = [];
	for (let index = 0; index < scores.length; index += 1) {
		const tied = index > 0 && sim(scores[index].mean) === sim(scores[index - 1].mean);
		ranks.push(tied ? ranks[index - 1] : index + 1);
	}
	return ranks;
};

// One case moving from 0 to 1 similarity changes a mean by 1 / cases. A lead
// smaller than that is not a clear win.
const leaders = (scores: Score[], total: number) => scores
	.filter(score => scores[0].mean - score.mean < 1 / total)
	.map(score => score.name);

const buildTables = (
	scores: Score[],
	total: number,
	groups: { name: string; label: string; count: number }[],
	rendererCell: (name: string) => string,
) => {
	const ranks = rankScores(scores);
	return {
		main: table([
			['Rank', 'Renderer', 'Mean similarity', 'Structural'],
			...scores.map((score, index) => [
				ranks[index],
				rendererCell(score.name),
				sim(score.mean),
				pct(score.structural, total),
			]),
		]),
		byGroup: table([
			['Rank', 'Renderer', ...groups.map(group => `${group.label} (n=${group.count})`)],
			...scores.map((score, index) => [
				ranks[index],
				score.name,
				...groups.map(group => sim(score.groupMeans.get(group.name)!)),
			]),
		]),
	};
};

const countGroups = (samples: Sample[], include: (group: string) => boolean) => {
	const counts = new Map<string, number>();
	for (const { group } of samples) {
		if (include(group)) {
			counts.set(group, (counts.get(group) ?? 0) + 1);
		}
	}
	return [...counts].map(([name, count]) => ({ name, label: name.replace(/\s*\(extension\)/, ''), count }));
};

/**
 * Compares every renderer against both ground-truth sets (the live GitHub
 * /markdown API and the official GFM spec) and returns the data the README's
 * mdeval markers inject: Markdown tables, the case/example counts, and the
 * winner summary used in the verdict. Pure — it neither logs nor writes files.
 */
export const computeAccuracy = async (): Promise<AccuracyReport> => {
	const cases = await loadCases();
	const apiSamples: Sample[] = await Promise.all(cases.map(async caseItem => ({
		markdown: caseItem.markdown,
		html: await fs.readFile(
			new URL(`../../corpus/${caseItem.category}/${caseItem.id}.html`, import.meta.url),
			'utf8',
		),
		group: caseItem.category,
	})));

	const spec = await loadSpec();
	const specSamples: Sample[] = spec.examples.map(example => ({
		markdown: example.markdown,
		html: example.html,
		group: example.section,
	}));

	const apiScores = scoreRenderers(apiSamples);
	const specScores = scoreRenderers(specSamples);
	const total = apiSamples.length;
	const specTotal = specSamples.length;

	// The renderer name links to its full per-case diff against GitHub,
	// committed under results/diffs/ by `pnpm diffs`.
	const apiTables = buildTables(
		apiScores,
		total,
		countGroups(apiSamples, () => true),
		name => link(`results/diffs/${name}.diff`, name),
	);
	const specTables = buildTables(
		specScores,
		specTotal,
		countGroups(specSamples, section => /extension/i.test(section)),
		name => name,
	);

	const apiWinner = apiScores[0];
	const specWinner = specScores[0];

	return {
		total,
		specTotal,
		specExcluded: {
			disabled: spec.excluded.filter(example => example.reason === 'disabled').length,
			extensionDependent: spec.excluded.filter(example => example.reason === 'extension-dependent').length,
		},
		apiChart: buildBarChart({
			title: 'Mean similarity to the GitHub API',
			yAxisLabel: 'Mean similarity',
			yMax: 1,
			bars: apiScores.map(score => ({ label: score.name, value: score.mean })),
		}),
		apiTable: apiTables.main,
		apiByCategory: apiTables.byGroup,
		specTable: specTables.main,
		specByExtension: specTables.byGroup,
		summary: {
			apiWinner: apiWinner.name,
			apiWinnerSimilarity: sim(apiWinner.mean),
			apiWinnerStructural: pct(apiWinner.structural, total),
			apiLeaders: leaders(apiScores, total),
			specWinner: specWinner.name,
			specWinnerSimilarity: sim(specWinner.mean),
			specLeaders: leaders(specScores, specTotal),
		},
	};
};

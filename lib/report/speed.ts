import fs from 'node:fs/promises';

import { table } from 'md-pen';

import { renderers } from '../renderers/index.ts';

/** results/speed.json, written by `pnpm bench` (scripts/bench.ts). */
export const speedResultsUrl = new URL('../../results/speed.json', import.meta.url);

export type SpeedResults = {
	environment: { node: string; platform: string; arch: string; cpu: string };
	/** The benchmarked document: every case joined into one string. */
	corpus: { cases: number; bytes: number };
	/** Sorted by mean render time, fastest first. */
	renderers: {
		name: string;
		version: string;
		/** Renderer calls measured (mitata batches fast functions into one sample). */
		calls: number;
		avgNs: number;
		p50Ns: number;
		p99Ns: number;
		minNs: number;
		maxNs: number;
	}[];
};

/**
 * Renderers whose means are within this percentage of the fastest (or slowest)
 * mean are reported as tied. Repeated runs on one machine swapped the top two,
 * which were 1-4% apart (notes/gfm-renderer-comparison/speed.md).
 */
export const tiePercent = 5;
const tieRatio = 1 + tiePercent / 100;

export type SpeedReport = {
	/** Markdown table: avg render time, throughput, and relative speed per renderer. */
	table: string;
	/** Benchmarked corpus size in KB (e.g. "6.3"). */
	corpusKb: string;
	/** Benchmark environment (e.g. "node 24.14.0, Apple M5 Pro"). */
	context: string;
	summary: {
		/** Every renderer within `tieRatio` of the fastest mean. */
		fastest: string[];
		/** Every renderer within `tieRatio` of the slowest mean. */
		slowest: string[];
		/** Every renderer, fastest mean first. */
		ranking: string[];
	};
};

/**
 * Builds the README's speed section from results/speed.json. Throws when the
 * benchmarked renderers or versions differ from the current ones, because the
 * figures would then describe code that no longer runs.
 */
export const computeSpeed = async (): Promise<SpeedReport> => {
	const results = JSON.parse(await fs.readFile(speedResultsUrl, 'utf8')) as SpeedResults;

	const benchmarked = new Set(results.renderers.map(({ name, version }) => `${name}@${version}`));
	const current = new Set(renderers.map(({ name, version }) => `${name}@${version}`));
	const missing = [...current.difference(benchmarked)];
	const removed = [...benchmarked.difference(current)];
	if (missing.length > 0 || removed.length > 0) {
		throw new Error(`results/speed.json is out of date (not benchmarked: ${missing.join(', ') || 'none'}; no longer present: ${removed.join(', ') || 'none'}). Run \`pnpm bench\`.`);
	}

	const rows = results.renderers;
	const fastestNs = rows[0]!.avgNs;
	const slowestNs = rows.at(-1)!.avgNs;

	const formatMs = (ns: number) => `${(ns / 1e6).toFixed(3)} ms`;
	const formatOps = (ns: number) => `${Math.round(1e9 / ns).toLocaleString('en-US')} ops/s`;
	const formatRelative = (ns: number) => (ns === fastestNs ? '1.00× (fastest)' : `${(ns / fastestNs).toFixed(2)}× slower`);

	const headers = ['Rank', 'Renderer', 'Avg / render', 'Throughput', 'Relative'];
	const tableRows = rows.map((row, index) => [
		index + 1,
		row.name,
		formatMs(row.avgNs),
		formatOps(row.avgNs),
		formatRelative(row.avgNs),
	]);

	const { environment } = results;
	return {
		table: table([headers, ...tableRows]),
		corpusKb: (results.corpus.bytes / 1024).toFixed(1),
		context: `node ${environment.node}, ${environment.cpu}`,
		summary: {
			fastest: rows.filter(row => row.avgNs / fastestNs <= tieRatio).map(row => row.name),
			slowest: rows.filter(row => slowestNs / row.avgNs <= tieRatio).map(row => row.name),
			ranking: rows.map(row => row.name),
		},
	};
};

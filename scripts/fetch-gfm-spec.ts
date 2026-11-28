import fs from 'node:fs/promises';

import cmark from 'cmark-gfm';

import { renderOptions } from '../lib/renderers/adapters/cmark-gfm.ts';
import type { ExcludedExample, SpecExample, SpecFile } from '../lib/spec.ts';

/**
 * Downloads the official GitHub Flavored Markdown spec test suite (the
 * cmark-gfm reference spec.txt) and parses its embedded examples into JSON.
 *
 * This is a second, rate-limit-free ground truth. Note: the spec's expected
 * HTML is the cmark-gfm reference output (unsanitized), which differs from the
 * live github.com API output (sanitized + extra extensions).
 *
 * Example selection follows upstream's test runner, test/spec_tests.py: it
 * skips examples tagged `disabled`, and runs each example with only the
 * extensions named in its fence info string (untagged = none). Renderers here
 * run every example with all extensions on, so an example whose expected HTML
 * depends on the other extensions being off is excluded too. See
 * notes/gfm-renderer-comparison/scoring.md.
 */

const SPEC_TAG = '0.29.0.gfm.13';
const SPEC_URL = `https://raw.githubusercontent.com/github/cmark-gfm/${SPEC_TAG}/test/spec.txt`;

const outputPath = new URL('../corpus/spec.json', import.meta.url);

// Spec encodes tabs as → (U+2192) in both markdown and HTML blocks.
const decodeTabs = (text: string) => text.replaceAll('\u2192', '\t');

const parseSpec = (source: string): SpecExample[] => {
	const lines = source.split('\n');
	const examples: SpecExample[] = [];

	let section = '';
	let exampleNumber = 0;
	let state: 'idle' | 'markdown' | 'html' = 'idle';
	let extensions: string[] = [];
	let markdownLines: string[] = [];
	let htmlLines: string[] = [];

	const fenceOpen = /^`{10,}\s*example\b/;
	const fenceClose = /^`{10,}\s*$/;

	for (const line of lines) {
		if (state === 'idle') {
			if (fenceOpen.test(line)) {
				state = 'markdown';
				extensions = line.replace(fenceOpen, '').trim().split(/\s+/).filter(Boolean);
				markdownLines = [];
				htmlLines = [];
			} else if (/^#{1,6}\s+/.test(line)) {
				section = line.replace(/^#{1,6}\s+/, '').trim();
			}
			continue;
		}

		if (state === 'markdown') {
			if (line === '.') {
				state = 'html';
			} else {
				markdownLines.push(line);
			}
			continue;
		}

		// state === 'html'
		if (fenceClose.test(line)) {
			exampleNumber += 1;
			examples.push({
				example: exampleNumber,
				section,
				extensions,
				markdown: decodeTabs(markdownLines.join('\n')),
				html: decodeTabs(htmlLines.join('\n')),
			});
			state = 'idle';
		} else {
			htmlLines.push(line);
		}
	}

	return examples;
};

// The cmark-gfm adapter renders every example with all of these extensions on.
const adapterExtensions = Object.entries(renderOptions.extensions)
	.filter(([, enabled]) => enabled)
	.map(([extension]) => extension);
const renderWithExtensions = (markdown: string, extensions: string[]) => cmark.renderHtmlSync(markdown, {
	...renderOptions,
	extensions: Object.fromEntries(extensions.map(extension => [extension, true])),
});

console.log(`Downloading GFM spec from ${SPEC_URL}`);
const response = await fetch(SPEC_URL);
if (!response.ok) {
	throw new Error(`Failed to download spec: ${response.status} ${response.statusText}`);
}
const source = await response.text();
const parsed = parseSpec(source);

if (parsed.length === 0) {
	throw new Error('Parsed 0 examples from spec — the format may have changed.');
}

const examples: SpecExample[] = [];
const excluded: ExcludedExample[] = [];
for (const example of parsed) {
	const { example: number, section, extensions } = example;
	if (extensions.includes('disabled')) {
		excluded.push({
			example: number, section, extensions, reason: 'disabled',
		});
		continue;
	}
	// Same engine on both sides, so a difference comes only from the extensions.
	const ownOutput = renderWithExtensions(example.markdown, extensions);
	const allOutput = renderWithExtensions(example.markdown, adapterExtensions);
	if (ownOutput !== allOutput) {
		excluded.push({
			example: number, section, extensions, reason: 'extension-dependent',
		});
		continue;
	}
	examples.push(example);
}

const specFile: SpecFile = { source: SPEC_URL, examples, excluded };
await fs.writeFile(outputPath, `${JSON.stringify(specFile, null, '\t')}\n`);

const sections = new Map<string, number>();
for (const example of examples) {
	sections.set(example.section, (sections.get(example.section) ?? 0) + 1);
}
console.log(`Parsed ${parsed.length} examples; kept ${examples.length} across ${sections.size} sections.`);
console.log('Excluded:');
for (const { example, reason, extensions } of excluded) {
	console.log(`  #${example} ${reason} [${extensions.join(' ')}]`);
}
console.log('Extension sections:');
for (const [section, count] of sections) {
	if (/extension/i.test(section)) {
		console.log(`  ${section}: ${count}`);
	}
}
console.log('Output: corpus/spec.json');

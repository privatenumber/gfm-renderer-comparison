import { fromHtml } from 'hast-util-from-html';

/**
 * Comparison strategy
 * ===================
 * We deliberately avoid lossy "normalize then string-compare" because that
 * forces us to enumerate, up front, every difference we're willing to forgive
 * (and silently hides the ones we didn't anticipate).
 *
 * Instead both outputs are parsed to a HAST tree and flattened to an ordered
 * token stream (open tags, individual attributes, text words, comments). The
 * longest common subsequence (LCS) of the two streams gives the similarity, and
 * equal streams count as a structural match.
 *
 * Parsing to HAST inherently ignores only things that are genuinely
 * insignificant in HTML: attribute order, boolean-attribute spelling
 * (`disabled` === `disabled=""`), and whitespace that does not render.
 * Whitespace inside `<pre>` renders, so it is compared exactly, except for a
 * final newline that browsers do not show.
 */

export type Comparison = {
	/** 2 * LCS / (actual tokens + expected tokens): 1 = identical token streams. */
	similarity: number;
	/** The token streams are equal. */
	structural: boolean;
};

type HastNode = {
	type: string;
	tagName?: string;
	value?: string;
	properties?: Record<string, unknown>;
	children?: HastNode[];
};

// HTML collapses only ASCII whitespace. `\s` would also match U+00A0 (`&nbsp;`)
// and U+3000, which render as visible spaces that do not collapse.
const asciiWhitespace = /[ \t\n\f\r]+/g;
const leadingWhitespace = /^[ \t\n\f\r]/;
const trailingWhitespace = /[ \t\n\f\r]$/;

// A loop, not /[ \t\n\f\r]+$/: that regex retries from every position of a
// whitespace run that is not at the end, which is quadratic (100,000 spaces
// before a final letter took 6 s in Node 26).
const trimTrailingWhitespace = (text: string) => {
	let end = text.length;
	while (end > 0 && ' \t\n\f\r'.includes(text[end - 1])) {
		end -= 1;
	}
	return text.slice(0, end);
};

const collapseWhitespace = (text: string) => text.replaceAll(asciiWhitespace, ' ').replace(/^ | $/g, '');

const serializeAttributeValue = (value: unknown): string => {
	if (value === true) {
		return 'true';
	}
	if (value === false) {
		return 'false';
	}
	if (Array.isArray(value)) {
		return value.join(' ');
	}
	return String(value);
};

// Block-level elements. Whitespace at their boundaries collapses away when
// rendered. Everything NOT listed here — including inline/phrasing elements and
// unknown/custom elements (e.g. GitHub's `<math-renderer>`) — is treated as
// inline, matching HTML's default `display: inline` for unknown tags, so spaces
// around it stay significant.
const blockTags = new Set([
	'address', 'article', 'aside', 'blockquote', 'body', 'caption', 'center',
	'col', 'colgroup', 'dd', 'details', 'dialog', 'div', 'dl', 'dt', 'fieldset',
	'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
	'head', 'header', 'hgroup', 'hr', 'html', 'legend', 'li', 'main', 'menu',
	'nav', 'ol', 'p', 'pre', 'section', 'summary', 'table', 'tbody', 'td',
	'tfoot', 'th', 'thead', 'tr', 'ul',
	// GitHub wraps tables in this custom block element.
	'markdown-accessiblity-table',
]);

// A whitespace marker. Text tokens start with '#'.
const spaceToken = '#␣';

// Inside <pre>: whitespace runs and words, in order.
const preTextRuns = /[ \t\n\f\r]+|[^ \t\n\f\r]+/g;

const lastTextNode = (node: HastNode): HastNode | undefined => {
	if (node.type === 'text') {
		return node;
	}
	const children = node.children ?? [];
	for (let index = children.length - 1; index >= 0; index -= 1) {
		const found = lastTextNode(children[index]);
		if (found) {
			return found;
		}
	}
	return undefined;
};

/**
 * A browser does not render a final newline after content in a `<pre>`: `a`
 * and `a\n` are both one line, but `\n` and `a\n\n` add a line each. Ending
 * non-empty content with `\n` gives the two forms of the same rendering one
 * spelling and keeps every other newline significant.
 */
const terminatePreText = (pre: HastNode) => {
	const text = lastTextNode(pre);
	if (text?.value && !text.value.endsWith('\n')) {
		text.value += '\n';
	}
};

/**
 * Flattens a HAST tree into an ordered stream of comparison tokens.
 * - Element:   `<tag` ... then sorted `@tag.attr=value` ... then `tag>`
 * - Text:      one `#word` token per whitespace-separated word
 * - Space:     `#␣` for rendered whitespace (significant); see model below
 * - Comment:   `!comment`
 *
 * Whitespace model: a single pending space is carried through the document-order
 * walk and committed before the next piece of content. It is committed across
 * inline-element boundaries (so `<em>a </em><em>b</em>` → "a b") but discarded at
 * block boundaries (so newlines/indentation between block tags collapse away, and
 * leading/trailing space inside a block is dropped). Runs collapse to one space;
 * intra-text spacing is captured implicitly by word-token separation.
 *
 * Inside `<pre>`, whitespace renders as written, so nothing collapses: each
 * token is a word with the exact whitespace before it (`#\n  b`). That
 * whitespace is carried across element boundaries, so highlighted code
 * (`<span>a</span> <span>b</span>`) gives the same text tokens as plain
 * `a b`. Whitespace left at `</pre>` becomes one trailing token. The only
 * normalization is the final newline (see `terminatePreText`).
 */
export const tokenize = (html: string): string[] => {
	const tree = fromHtml(html, { fragment: true }) as HastNode;
	const tokens: string[] = [];

	let pendingSpace = false; // whitespace seen but not yet committed
	let atBlockEdge = true; // suppress whitespace at the start/end of a block
	let preDepth = 0; // > 0 while inside a <pre>
	let preWhitespace = ''; // exact whitespace inside a <pre> not yet attached to a word

	const commitSpace = () => {
		if (pendingSpace && !atBlockEdge) {
			tokens.push(spaceToken);
		}
		pendingSpace = false;
	};

	const walk = (node: HastNode) => {
		switch (node.type) {
			case 'root': {
				node.children?.forEach(walk);
				break;
			}
			case 'element': {
				const tag = node.tagName ?? 'unknown';

				const pushOpenTag = () => {
					tokens.push(`<${tag}`);
					const properties = node.properties ?? {};
					for (const key of Object.keys(properties).sort()) {
						tokens.push(`@${tag}.${key}=${serializeAttributeValue(properties[key])}`);
					}
				};

				// A line break is a line edge: whitespace on either side of it is
				// insignificant formatting (cmark serializes "<br>\nLine"; others "<br>Line").
				if (tag === 'br') {
					pendingSpace = false;
					pushOpenTag();
					node.children?.forEach(walk);
					tokens.push(`${tag}>`);
					pendingSpace = false;
					atBlockEdge = true;
					break;
				}

				const isBlock = blockTags.has(tag);
				if (isBlock) {
					pendingSpace = false;
					atBlockEdge = true;
				} else {
					commitSpace(); // an inline element is content; flush whitespace before it
				}
				pushOpenTag();
				if (!isBlock) {
					atBlockEdge = false;
				}
				if (tag === 'pre') {
					terminatePreText(node);
					preDepth += 1;
				}
				node.children?.forEach(walk);
				if (tag === 'pre') {
					preDepth -= 1;
					if (preDepth === 0 && preWhitespace) {
						tokens.push(`#${preWhitespace}`);
						preWhitespace = '';
					}
				}
				tokens.push(`${tag}>`);
				if (isBlock) {
					pendingSpace = false;
					atBlockEdge = true;
				} else {
					atBlockEdge = false; // more inline content may follow this element
				}
				break;
			}
			case 'text': {
				const raw = node.value ?? '';
				if (preDepth > 0) {
					for (const [run] of raw.matchAll(preTextRuns)) {
						if (leadingWhitespace.test(run)) {
							preWhitespace += run;
						} else {
							tokens.push(`#${preWhitespace}${run}`);
							preWhitespace = '';
						}
					}
					break;
				}
				const collapsed = collapseWhitespace(raw);
				if (!collapsed) {
					if (raw) {
						pendingSpace = true;
					}
					break;
				}
				if (leadingWhitespace.test(raw)) {
					pendingSpace = true;
				}
				const words = collapsed.split(' ');
				for (let index = 0; index < words.length; index += 1) {
					if (index === 0) {
						commitSpace();
					}
					tokens.push(`#${words[index]}`);
					atBlockEdge = false;
				}
				if (trailingWhitespace.test(raw)) {
					pendingSpace = true;
				}
				break;
			}
			case 'comment': {
				const value = node.value ?? '';
				tokens.push(`!${preDepth > 0 ? value : collapseWhitespace(value)}`);
				break;
			}
			default: // doctype, etc. — ignore
				break;
		}
	};

	walk(tree);
	return tokens;
};

/**
 * Length of the longest common subsequence of two token streams. The common
 * prefix and suffix are matched directly, and the rest uses the standard
 * dynamic program with two rows of the shorter side: O(n * m) time and
 * O(min(n, m)) memory. A full (n + 1) * (m + 1) table runs out of memory on
 * documents of about 80 KB. See notes/gfm-renderer-comparison/scoring.md.
 */
const lcsLength = (a: string[], b: string[]): number => {
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) {
		start += 1;
	}
	let endA = a.length;
	let endB = b.length;
	while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
		endA -= 1;
		endB -= 1;
	}
	const matched = start + (a.length - endA);

	const middleA = a.slice(start, endA);
	const middleB = b.slice(start, endB);
	const [outer, inner] = middleA.length >= middleB.length ? [middleA, middleB] : [middleB, middleA];

	let previous = new Int32Array(inner.length + 1);
	let current = new Int32Array(inner.length + 1);
	for (const token of outer) {
		for (let j = 1; j <= inner.length; j += 1) {
			current[j] = token === inner[j - 1]
				? previous[j - 1] + 1
				: Math.max(previous[j], current[j - 1]);
		}
		[previous, current] = [current, previous];
	}

	return matched + previous[inner.length];
};

/**
 * Compares a renderer's output (`actual`) against ground-truth HTML (`expected`).
 * `similarity` is 2 * LCS / (n + m) over the two token streams: an
 * order-sensitive ratio, the formula of Python's
 * `difflib.SequenceMatcher.ratio()` with an exact LCS (1 = identical, 0 =
 * nothing in common).
 *
 * Both inputs have trailing ASCII whitespace removed first. Most engines end
 * their output with `\n` and the references do not. When the input ends inside an unclosed inline
 * element, such as `<p><a href="x"></p>`, the HTML parser reconstructs that
 * element for the trailing text node, so the `\n` alone changes the tree.
 */
export const compare = (actual: string, expected: string): Comparison => {
	const expectedTokens = tokenize(trimTrailingWhitespace(expected));
	const actualTokens = tokenize(trimTrailingWhitespace(actual));

	const total = expectedTokens.length + actualTokens.length;
	if (total === 0) {
		return { similarity: 1, structural: true };
	}

	const lcs = lcsLength(expectedTokens, actualTokens);
	return {
		similarity: (2 * lcs) / total,
		structural: lcs === expectedTokens.length && lcs === actualTokens.length,
	};
};

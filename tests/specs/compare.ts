import { describe, test, expect } from 'manten';

import { compare, tokenize } from '../../lib/compare.ts';

describe('compare', () => {
	test('identical HTML is a structural match with similarity 1', () => {
		const html = '<p>Hello <strong>world</strong></p>';
		expect(compare(html, html)).toStrictEqual({ similarity: 1, structural: true });
	});

	test('attribute order and boolean-attribute spelling are treated as equal', () => {
		const actual = '<input disabled="" type="checkbox">';
		const expected = '<input type="checkbox" disabled>';
		expect(compare(actual, expected)).toStrictEqual({ similarity: 1, structural: true });
	});

	test('insignificant whitespace between block tags is ignored', () => {
		const result = compare('<ul>\n<li>a</li>\n</ul>', '<ul><li>a</li></ul>');
		expect(result).toStrictEqual({ similarity: 1, structural: true });
	});

	test('only trailing ASCII whitespace is trimmed', () => {
		expect(compare('<p>a</p> ', '<p>a</p>')).toStrictEqual({ similarity: 1, structural: true });

		// A trailing non-breaking space is visible text, not trimmable whitespace.
		expect(compare('<p>a</p>\u00A0', '<p>a</p>').structural).toBe(false);
	});

	test('a trailing newline after an unclosed inline element is ignored', () => {
		// The parser reconstructs the unclosed <a> for a trailing "\n" text node,
		// so without trimming, GFM spec example 632 would not match itself.
		const result = compare('<p><a href="x"></p>\n', '<p><a href="x"></p>');
		expect(result).toStrictEqual({ similarity: 1, structural: true });
	});

	test('significant whitespace adjacent to an inline element is NOT ignored', () => {
		// Rendered text differs ("ab" vs "a b"); these must not compare as identical.
		const result = compare('<p>a<em>b</em></p>', '<p>a <em>b</em></p>');
		expect(result.similarity).toBeLessThan(1);
		expect(result.structural).toBe(false);
	});

	test('significant whitespace between two inline elements is NOT ignored', () => {
		// "ab" vs "a b" again, via a whitespace-only text node between inline tags.
		const result = compare('<p><em>a</em><em>b</em></p>', '<p><em>a</em> <em>b</em></p>');
		expect(result.similarity).toBeLessThan(1);
		expect(result.structural).toBe(false);
	});

	test('whitespace at an inline element boundary (inside the tag) is NOT ignored', () => {
		// "<em>a </em><em>b</em>" renders "a b"; "<em>a</em><em>b</em>" renders "ab".
		// The space is the trailing text of the first <em>, so it must flow across
		// the element boundary.
		const result = compare('<p><em>a</em><em>b</em></p>', '<p><em>a </em><em>b</em></p>');
		expect(result.similarity).toBeLessThan(1);
		expect(result.structural).toBe(false);
	});

	test('whitespace after an inline void control (input) is NOT ignored', () => {
		// Task-list shape: "<input> item" renders "[ ] item"; "<input>item" renders "[ ]item".
		const result = compare('<p><input>item</p>', '<p><input> item</p>');
		expect(result.similarity).toBeLessThan(1);
		expect(result.structural).toBe(false);
	});

	test('formatter whitespace around <br> is ignored (same hard break)', () => {
		// cmark/GitHub serialize a hard break as "<br>\nLine"; marked emits "<br>Line".
		// Both render the same line break, so the source newline must not be a diff.
		const result = compare('<p>a<br>b</p>', '<p>a<br>\nb</p>');
		expect(result).toStrictEqual({ similarity: 1, structural: true });
	});

	test('whitespace around an unknown/custom inline element is NOT ignored', () => {
		// Unknown/custom elements (e.g. GitHub's <math-renderer>) render inline per
		// HTML, so spaces around them are significant: "a x b" vs "axb".
		const result = compare(
			'<p>a<custom-el>x</custom-el>b</p>',
			'<p>a <custom-el>x</custom-el> b</p>',
		);
		expect(result.similarity).toBeLessThan(1);
		expect(result.structural).toBe(false);
	});

	test('whitespace inside <pre> is compared exactly', () => {
		// Lost indentation and a tab turned into spaces both change rendered code.
		const indentation = compare('<pre><code>a\nb\n</code></pre>', '<pre><code>a\n  b\n</code></pre>');
		expect(indentation.structural).toBe(false);

		const tab = compare('<pre><code>a    b\n</code></pre>', '<pre><code>a\tb\n</code></pre>');
		expect(tab.structural).toBe(false);

		const same = compare('<pre><code>a\tb\n</code></pre>', '<pre><code>a\tb\n</code></pre>');
		expect(same).toStrictEqual({ similarity: 1, structural: true });
	});

	test('<pre> whitespace is carried across element boundaries', () => {
		// Highlighted code splits words and spaces into separate text nodes; the
		// text tokens must not depend on where those nodes split.
		const textTokens = (html: string) => tokenize(html).filter(token => token.startsWith('#'));
		const highlighted = '<pre><code><span>const</span> <span>x</span> =\n  <span>1</span></code></pre>';
		const plain = '<pre><code>const x =\n  1</code></pre>';
		expect(textTokens(highlighted)).toStrictEqual(textTokens(plain));
	});

	test('only a final newline after <pre> content is insignificant', () => {
		// Browsers render "a" and "a\n" as one line, but "" as none and "a\n\n" as two.
		const final = compare('<pre><code>a</code></pre>', '<pre><code>a\n</code></pre>');
		expect(final).toStrictEqual({ similarity: 1, structural: true });

		const empty = compare('<pre><code></code></pre>', '<pre><code>\n</code></pre>');
		expect(empty.structural).toBe(false);

		const blankLine = compare('<pre><code>a\n</code></pre>', '<pre><code>a\n\n</code></pre>');
		expect(blankLine.structural).toBe(false);
	});

	test('a non-breaking space is not collapsed like an ASCII space', () => {
		// &nbsp; renders as a visible space that does not collapse or wrap.
		const result = compare('<p>a b</p>', '<p>a&nbsp;b</p>');
		expect(result.structural).toBe(false);

		const ideographic = compare('<p>a b</p>', '<p>a　b</p>');
		expect(ideographic.structural).toBe(false);
	});

	test('a missing attribute is detected', () => {
		const result = compare('<a href="x">y</a>', '<a href="x" rel="nofollow">y</a>');
		expect(result.structural).toBe(false);
		expect(result.similarity).toBeLessThan(1);
	});

	test('differing tag names (e.g. <s> vs <del>) are detected', () => {
		// Tokens: <s, #x, s> vs <del, #x, del>, so only the text token is shared.
		const result = compare('<s>x</s>', '<del>x</del>');
		expect(result).toStrictEqual({ similarity: 1 / 3, structural: false });
	});

	test('similarity is 2 * LCS / (n + m)', () => {
		// Tokens: <p, #hello, #there, p> vs <p, #hello, #world, p>; LCS = 3.
		const result = compare('<p>hello there</p>', '<p>hello world</p>');
		expect(result).toStrictEqual({ similarity: 0.75, structural: false });
	});

	test('completely different output yields low similarity', () => {
		const result = compare('<p>text</p>', '<table><tr><td>a</td></tr></table>');
		expect(result.similarity).toBeLessThan(0.3);
	});
});

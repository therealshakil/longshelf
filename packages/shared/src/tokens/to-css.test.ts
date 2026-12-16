import { describe, expect, it } from 'vitest';
import { cssVar, tokens, tokensToCss, tokensToPlainCss } from './index.ts';

describe('tokensToCss and tokensToPlainCss', () => {
	it('emits every token as a --r-* custom property in both modes', () => {
		const full = tokensToCss(tokens);
		const plain = tokensToPlainCss(tokens);

		for (const token of tokens) {
			const name = `${cssVar(token.name)}:`;
			expect(full, name).toContain(name);
			expect(plain, name).toContain(name);
		}
	});

	it('includes @theme inline only when tailwind is enabled', () => {
		const full = tokensToCss(tokens);
		const plain = tokensToPlainCss(tokens);

		expect(full).toContain('@theme inline {');
		expect(plain).not.toContain('@theme inline');
	});

	it('keeps identical :root, prefers-color-scheme, and [data-theme] blocks between full and plain output', () => {
		const full = tokensToCss(tokens, { generator: 'test' });
		const plain = tokensToPlainCss(tokens, 'test');

		expect(full.startsWith(plain)).toBe(true);
		expect(plain).toContain('@media (prefers-color-scheme: dark)');
		expect(plain).toContain("[data-theme='light']");
		expect(plain).toContain("[data-theme='dark']");
		expect(plain).toContain("[data-theme='night']");
	});
});

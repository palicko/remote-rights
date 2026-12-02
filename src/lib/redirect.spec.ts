import { describe, expect, it } from 'vitest';
import { safeNext } from './redirect.ts';

describe('safeNext', () => {
	it('keeps same-site paths', () => {
		expect(safeNext('/nights/abc?x=1')).toBe('/nights/abc?x=1');
	});

	it('refuses other sites and tricks browsers normalise', () => {
		for (const bad of [
			'//evil.com',
			'/\\evil.com',
			'/a\\b',
			'https://evil.com',
			'/\tx',
			'',
			null
		]) {
			expect(safeNext(bad)).toBe('/');
		}
	});
});

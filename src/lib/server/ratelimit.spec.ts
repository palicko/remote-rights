import { describe, expect, it } from 'vitest';
import { allow } from './ratelimit.ts';

describe('allow', () => {
	it('blocks after max hits in the window and frees up after it', () => {
		const t = 1_000_000;
		expect([1, 2, 3].map((i) => allow('k1', 3, 1000, t + i))).toEqual([true, true, true]);
		expect(allow('k1', 3, 1000, t + 500)).toBe(false);
		expect(allow('k1', 3, 1000, t + 1002)).toBe(true);
	});

	it('keeps keys apart', () => {
		expect(allow('a', 1, 1000, 0)).toBe(true);
		expect(allow('b', 1, 1000, 0)).toBe(true);
		expect(allow('a', 1, 1000, 1)).toBe(false);
	});
});

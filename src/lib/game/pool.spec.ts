import { describe, expect, it } from 'vitest';
import { dealPool, lockedIds } from './pool.ts';
import { newRound, play } from './rules.ts';

const m = (id: number, extra: Partial<{ genres: string[]; runtime: number }> = {}) => ({
	id,
	genres: extra.genres ?? ['Drama'],
	runtime: extra.runtime ?? 100,
	year: 2020,
	language: 'en'
});
const list = [m(1), m(2), m(3), m(4, { genres: ['Comedy'] }), m(5, { runtime: 200 })];

describe('dealPool', () => {
	it('skips the table, the vetoed movie and locked picks', () => {
		let round = play(newRound(), { type: 'deal', movies: ['1', '2', '3'] });
		round = play(round, { type: 'joker', movie: '2' });
		const locked = lockedIds([{ round: { ...newRound(), pick: '4' } }, { round: newRound() }]);
		expect(dealPool(list, { round, locked }).map((x) => x.id)).toEqual([5]);
	});

	it('applies seen and filters when asked', () => {
		const pool = dealPool(list, {
			round: newRound(),
			locked: new Set(),
			friendSeen: new Set([1]),
			filters: { genre: 'Drama', maxRuntime: 150 }
		});
		expect(pool.map((x) => x.id)).toEqual([2, 3]);
	});
});

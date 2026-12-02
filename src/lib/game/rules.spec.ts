import { describe, expect, it } from 'vitest';
import { dealable, draw, newRound, play, RuleError, type Round } from './rules.ts';

const dealt = (): Round => play(newRound(), { type: 'deal', movies: ['a', 'b', 'c'] });

describe('deal', () => {
	it('needs exactly 3 different movies', () => {
		expect(() => play(newRound(), { type: 'deal', movies: ['a', 'b'] })).toThrow(RuleError);
		expect(() => play(newRound(), { type: 'deal', movies: ['a', 'a', 'b'] })).toThrow(RuleError);
		expect(dealt()).toMatchObject({ phase: 'choosing', hand: ['a', 'b', 'c'] });
	});

	it('happens once', () => {
		expect(() => play(dealt(), { type: 'deal', movies: ['d', 'e', 'f'] })).toThrow(RuleError);
	});
});

describe('joker', () => {
	it('swaps only the Jokered movie, in the same slot', () => {
		const r = play(play(dealt(), { type: 'joker', movie: 'b' }), { type: 'replace', movie: 'd' });
		expect(r).toMatchObject({ phase: 'choosing', hand: ['a', 'd', 'c'], jokered: 'b' });
	});

	it('can be played once per round, then a pick is forced', () => {
		const r = play(play(dealt(), { type: 'joker', movie: 'a' }), { type: 'replace', movie: 'd' });
		expect(() => play(r, { type: 'joker', movie: 'd' })).toThrow(/already used/);
		expect(play(r, { type: 'pick', movie: 'd' })).toMatchObject({ phase: 'picked', pick: 'd' });
	});

	it('keeps the Jokered movie out for tonight', () => {
		const r = play(dealt(), { type: 'joker', movie: 'a' });
		expect(() => play(r, { type: 'replace', movie: 'a' })).toThrow(/out for tonight/);
		expect(() => play(r, { type: 'replace', movie: 'b' })).toThrow(/already on the table/);
		const ids = dealable(
			r,
			['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }))
		).map((m) => m.id);
		expect(ids).toEqual(['d', 'e']);
	});

	it('blocks picking while a replacement is pending', () => {
		const r = play(dealt(), { type: 'joker', movie: 'a' });
		expect(() => play(r, { type: 'pick', movie: 'b' })).toThrow(RuleError);
	});
});

describe('pick', () => {
	it('only takes a movie from the table', () => {
		expect(() => play(dealt(), { type: 'pick', movie: 'z' })).toThrow(RuleError);
	});
});

describe('draw', () => {
	const pool = [
		{ id: 'fav', favorite: true },
		{ id: 'plain', favorite: false }
	];

	it('weights favorites 3x (total weight 4: [0, 3) is the favorite)', () => {
		expect(draw(pool, 1, () => 0.74)[0].id).toBe('fav');
		expect(draw(pool, 1, () => 0.76)[0].id).toBe('plain');
	});

	it('never repeats a movie and stops when the pool runs out', () => {
		const out = draw(pool, 5, () => 0.999999);
		expect(out.map((m) => m.id).sort()).toEqual(['fav', 'plain']);
	});
});

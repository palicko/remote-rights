import { describe, expect, it } from 'vitest';
import { sortFromParam, sortMovies } from './filters.ts';

const m = (title: string, year: number | null, rating: number | null) => ({ title, year, rating });
const list = [
	m('Dune', 2021, 7.8),
	m('Alien', 1979, 8.5),
	m('Brick', null, null),
	m('Coda', 2021, 8)
];
const titles = (s: Parameters<typeof sortMovies>[1]) => sortMovies(list, s).map((x) => x.title);

describe('sortMovies', () => {
	it('keeps the incoming order for added', () => {
		expect(titles('added')).toEqual(['Dune', 'Alien', 'Brick', 'Coda']);
	});
	it('sorts by rating, best first, unknown last', () => {
		expect(titles('rating')).toEqual(['Alien', 'Coda', 'Dune', 'Brick']);
	});
	it('sorts by year both ways, ties by title, unknown last', () => {
		expect(titles('newest')).toEqual(['Coda', 'Dune', 'Alien', 'Brick']);
		expect(titles('oldest')).toEqual(['Alien', 'Coda', 'Dune', 'Brick']);
	});
	it('sorts by title', () => {
		expect(titles('title')).toEqual(['Alien', 'Brick', 'Coda', 'Dune']);
	});
	it('ignores unknown sort params', () => {
		expect(sortFromParam('rating')).toBe('rating');
		expect(sortFromParam('toString')).toBeNull();
		expect(sortFromParam(null)).toBeNull();
	});
});

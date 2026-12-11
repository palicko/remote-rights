import { describe, expect, it } from 'vitest';
import { parseCsv, parseImdbExport } from './csv.ts';

describe('parseCsv', () => {
	it('handles quotes, escaped quotes, commas and newlines in fields', () => {
		expect(parseCsv('a,"b, c","say ""hi""","line\nbreak"\n1,2,3,4')).toEqual([
			['a', 'b, c', 'say "hi"', 'line\nbreak'],
			['1', '2', '3', '4']
		]);
	});

	it('strips the BOM, handles CRLF and skips blank lines', () => {
		expect(parseCsv('﻿x,y\r\n\r\n1,\r\n')).toEqual([
			['x', 'y'],
			['1', '']
		]);
	});
});

describe('parseImdbExport', () => {
	const csv = [
		'Position,Const,Created,Title,Title Type',
		'1,tt15239678,2024-01-01,"Dune: Part Two",Movie',
		'2,tt0903747,2024-01-02,Breaking Bad,TV Series',
		'3,tt0245429,2024-01-03,"Spirited Away, the",movie',
		'4,tt1234567,2024-01-04,Some TV film,tvMovie',
		'5,tt15239678,2024-01-05,Dune again,Movie',
		'6,tt7654321,2024-01-06,Old TV film,TV Movie'
	].join('\r\n');

	it('keeps unique movie and TV movie IDs and counts the rest as skipped', () => {
		expect(parseImdbExport(csv)).toEqual({
			ids: ['tt15239678', 'tt0245429', 'tt1234567', 'tt7654321'],
			skipped: 1,
			ratedAt: null
		});
	});

	it('reads a ratings export with the date each movie was rated', () => {
		const ratings = [
			'Const,Your Rating,Date Rated,Title,Original Title,URL,Title Type,IMDb Rating',
			'tt0068646,10,2021-03-04,The Godfather,The Godfather,https://x,Movie,9.2',
			'tt0903747,9,2021-03-05,Breaking Bad,Breaking Bad,https://x,TV Series,9.5',
			'tt0816692,8,,Interstellar,Interstellar,https://x,Movie,8.7'
		].join('\n');
		const r = parseImdbExport(ratings);
		expect(r.ids).toEqual(['tt0068646', 'tt0816692']);
		expect(r.skipped).toBe(1);
		expect(r.ratedAt).toEqual(new Map([['tt0068646', new Date('2021-03-04')]]));
	});

	it('rejects files without a Const column', () => {
		expect(() => parseImdbExport('Title,Year\nX,2000')).toThrow(/IMDb export/);
	});
});

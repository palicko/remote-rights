import { describe, expect, it } from 'vitest';
import { suggestPicker, type PastNight } from './picker.ts';

const pair: [string, string] = ['palo', 'jana'];
const d = (day: number) => new Date(Date.UTC(2026, 11, day, 19));
const night = (
	day: number,
	pickerId: string,
	status: PastNight['status'] = 'watched'
): PastNight => ({
	startsAt: d(day),
	pickerId,
	status
});

describe('suggestPicker', () => {
	it('lets the creator start when there is no history', () => {
		expect(suggestPicker(pair, 'jana', [], d(10))).toBe('jana');
	});

	it('alternates from the latest earlier night', () => {
		const history = [night(1, 'jana'), night(3, 'palo')];
		expect(suggestPicker(pair, 'jana', history, d(10))).toBe('jana');
	});

	it('counts upcoming nights but skips cancelled, declined and expired ones', () => {
		const history = [
			night(1, 'jana'),
			night(5, 'palo', 'cancelled'),
			night(6, 'palo', 'declined'),
			night(7, 'palo', 'expired'),
			night(8, 'palo', 'accepted')
		];
		expect(suggestPicker(pair, 'palo', history, d(10))).toBe('jana');
		expect(suggestPicker(pair, 'palo', history.slice(0, 4), d(10))).toBe('palo');
	});

	it('only looks at nights before the new one', () => {
		const history = [night(1, 'jana'), night(20, 'jana', 'accepted')];
		expect(suggestPicker(pair, 'jana', history, d(10))).toBe('palo');
	});

	it('counts a night planned earlier for the same start, latest created first', () => {
		const sameDay = [
			{ ...night(10, 'jana'), createdAt: new Date(1) },
			{ ...night(10, 'palo'), createdAt: new Date(2) }
		];
		expect(suggestPicker(pair, 'jana', sameDay, d(10))).toBe('jana');
	});

	it('ignores nights whose picker left', () => {
		expect(suggestPicker(pair, 'palo', [night(1, 'gone')], d(10))).toBe('palo');
	});
});

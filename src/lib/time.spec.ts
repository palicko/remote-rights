import { describe, expect, it } from 'vitest';
import { dateInZone, endOfNightDay, formatNight, timeInZone, zonedToUtc } from './time.ts';

describe('zonedToUtc', () => {
	it('handles winter (CET, +1) and summer (CEST, +2)', () => {
		expect(zonedToUtc('2026-12-05', '20:30').toISOString()).toBe('2026-12-05T19:30:00.000Z');
		expect(zonedToUtc('2026-07-05', '20:30').toISOString()).toBe('2026-07-05T18:30:00.000Z');
	});

	it('handles the DST switch days', () => {
		// 2026-03-29 02:00 → 03:00; 2026-10-25 03:00 → 02:00.
		expect(zonedToUtc('2026-03-29', '12:00').toISOString()).toBe('2026-03-29T10:00:00.000Z');
		expect(zonedToUtc('2026-10-25', '12:00').toISOString()).toBe('2026-10-25T11:00:00.000Z');
	});

	it('round-trips through the display helpers', () => {
		const at = zonedToUtc('2026-12-31', '23:45');
		expect(dateInZone(at)).toBe('2026-12-31');
		expect(timeInZone(at)).toBe('23:45');
		expect(formatNight(at, true)).toBe('Thu 31 Dec · 23:45');
		expect(formatNight(zonedToUtc('2026-12-31'), false)).toBe('Thu 31 Dec');
	});

	it('finds the end of the night day across a month end', () => {
		expect(endOfNightDay(zonedToUtc('2026-12-31', '20:00')).toISOString()).toBe(
			'2026-12-31T23:00:00.000Z'
		);
	});
});

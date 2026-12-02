import { describe, expect, it } from 'vitest';
import { zonedToUtc } from '#lib/time.ts';
import { hasStarted, inviteExpired, reminderAt } from './schedule.ts';

describe('schedule', () => {
	const night = zonedToUtc('2026-12-05', '20:30');

	it('expires an invite only after the night day ends', () => {
		expect(inviteExpired(night, zonedToUtc('2026-12-05', '23:59'))).toBe(false);
		expect(inviteExpired(night, zonedToUtc('2026-12-06', '00:00'))).toBe(true);
	});

	it('reminds at 10:00 local the next day, also across the DST switch', () => {
		expect(reminderAt(night).toISOString()).toBe('2026-12-06T09:00:00.000Z');
		expect(reminderAt(zonedToUtc('2026-03-28')).toISOString()).toBe('2026-03-29T08:00:00.000Z');
	});

	it('lets a date-only night be marked from 00:00', () => {
		const dateOnly = zonedToUtc('2026-12-05');
		expect(hasStarted(dateOnly, zonedToUtc('2026-12-04', '23:59'))).toBe(false);
		expect(hasStarted(dateOnly, zonedToUtc('2026-12-05', '00:01'))).toBe(true);
	});
});

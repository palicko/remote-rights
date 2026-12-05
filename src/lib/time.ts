// Time-zone helpers. Times are stored in UTC and shown in one fixed zone (all users are in Slovakia).

export const APP_TIMEZONE = 'Europe/Bratislava';

/** Offset of `zone` from UTC at `utc`, in minutes (e.g. 60 for CET, 120 for CEST). */
function offsetMinutes(utc: Date, zone: string): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: zone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	}).formatToParts(utc);
	const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
	const asUtc = Date.UTC(
		get('year'),
		get('month') - 1,
		get('day'),
		get('hour'),
		get('minute'),
		get('second')
	);
	return Math.round((asUtc - utc.getTime()) / 60_000);
}

/** Wall-clock `date` (YYYY-MM-DD) and `time` (HH:MM, default 00:00) in `zone`, as a UTC Date. */
export function zonedToUtc(date: string, time = '00:00', zone = APP_TIMEZONE): Date {
	const [y, m, d] = date.split('-').map(Number);
	const [hh, mm] = time.split(':').map(Number);
	const guess = Date.UTC(y, m - 1, d, hh, mm);
	// Two passes settle the offset across DST changes.
	let utc = guess - offsetMinutes(new Date(guess), zone) * 60_000;
	utc = guess - offsetMinutes(new Date(utc), zone) * 60_000;
	return new Date(utc);
}

/** YYYY-MM-DD of `at` in `zone`. */
export function dateInZone(at: Date, zone = APP_TIMEZONE): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(at);
}

/** HH:MM of `at` in `zone`. */
export function timeInZone(at: Date, zone = APP_TIMEZONE): string {
	return new Intl.DateTimeFormat('en-GB', {
		timeZone: zone,
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).format(at);
}

/** "Fri 5 Dec · 20:30", or "Fri 5 Dec" for date-only nights. */
export function formatNight(startsAt: Date, hasTime: boolean, zone = APP_TIMEZONE): string {
	const day = new Intl.DateTimeFormat('en-GB', {
		timeZone: zone,
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	}).format(startsAt);
	return hasTime ? `${day} · ${timeInZone(startsAt, zone)}` : day;
}

/** formatNight, or "Next movie night" for an undated one. */
export const nightWhen = (n: { startsAt: Date; hasTime: boolean; undated: boolean }) =>
	n.undated ? 'Next movie night' : formatNight(n.startsAt, n.hasTime);

/** Midnight that ends the night's calendar day, in UTC. */
export function endOfNightDay(startsAt: Date, zone = APP_TIMEZONE): Date {
	const [y, m, d] = dateInZone(startsAt, zone).split('-').map(Number);
	const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
	return zonedToUtc(next, '00:00', zone);
}

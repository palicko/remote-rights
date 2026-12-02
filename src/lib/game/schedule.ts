// When the scheduler acts on a night. Pure time math on top of #lib/time.ts.

import { dateInZone, endOfNightDay, zonedToUtc } from '#lib/time.ts';

/** An invite nobody accepted expires when the night's day ends. */
export const inviteExpired = (startsAt: Date, now: Date) => now >= endOfNightDay(startsAt);

/** 10:00 local on the day after the night: time to ask "did you watch it?". */
export const reminderAt = (startsAt: Date) =>
	zonedToUtc(dateInZone(endOfNightDay(startsAt)), '10:00');

/** A night can be marked watched once it has started (00:00 on its date when there's no time). */
export const hasStarted = (startsAt: Date, now: Date) => now >= startsAt;

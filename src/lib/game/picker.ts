import type { NightStatus } from '#lib/server/db/schema.ts';

export interface PastNight {
	startsAt: Date;
	pickerId: string | null;
	status: NightStatus;
	/** Breaks ties between nights with the same start (two date-only nights on one day). */
	createdAt?: Date;
}

/** Nights that count for taking turns: watched, or still on the calendar. */
const COUNTS: NightStatus[] = ['watched', 'accepted', 'invited'];

/** The pair's latest counting night before `startsAt`, or undefined when there's none. */
export function lastNight<T extends PastNight>(
	members: [string, string],
	history: T[],
	startsAt: Date
): T | undefined {
	return history
		.filter(
			(n) =>
				COUNTS.includes(n.status) &&
				n.pickerId !== null &&
				members.includes(n.pickerId) &&
				// <=: a night already planned for the same start came first.
				n.startsAt.getTime() <= startsAt.getTime()
		)
		.sort(
			(a, b) =>
				b.startsAt.getTime() - a.startsAt.getTime() ||
				(b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
		)[0];
}

/**
 * Whose turn it is for a night at `startsAt`: the member who didn't pick the pair's latest
 * counting night before it. With no history, the creator starts.
 */
export function suggestPicker(
	members: [string, string],
	creatorId: string,
	history: PastNight[],
	startsAt: Date
): string {
	const last = lastNight(members, history, startsAt);
	if (!last) return creatorId;
	return last.pickerId === members[0] ? members[1] : members[0];
}

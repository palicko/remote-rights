// Which of the picker's movies can go on the table tonight. Pure, so it's tested without a DB.

import { applyFilters, type Filterable, type MovieFilters } from '#lib/filters.ts';
import type { Round } from './rules.ts';

/** Picks of the picker's other open nights: locked until that night is watched or cancelled. */
export function lockedIds(otherOpenNights: { round: Round }[]): Set<number> {
	return new Set(otherOpenNights.flatMap((n) => (n.round.pick ? [Number(n.round.pick)] : [])));
}

/**
 * Movies that may be dealt: not on the table, not vetoed, not locked. Random draws also skip
 * movies the friend has seen and apply the filters; hand-picks only warn about those.
 */
export function dealPool<T extends { id: number } & Filterable>(
	watchlist: T[],
	opts: {
		round: Round;
		locked: Set<number>;
		friendSeen?: Set<number>;
		filters?: MovieFilters;
	}
): T[] {
	const out = new Set([...opts.round.hand, ...(opts.round.jokered ? [opts.round.jokered] : [])]);
	const pool = watchlist.filter(
		(m) => !out.has(String(m.id)) && !opts.locked.has(m.id) && !opts.friendSeen?.has(m.id)
	);
	return opts.filters ? applyFilters(pool, opts.filters) : pool;
}

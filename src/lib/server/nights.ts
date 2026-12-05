import { and, eq, inArray } from 'drizzle-orm';
import type { MovieFilters } from '#lib/filters.ts';
import { suggestPicker } from '#lib/game/picker.ts';
import { dealPool, lockedIds } from '#lib/game/pool.ts';
import {
	draw,
	HAND_SIZE,
	newRound,
	play,
	RuleError,
	type Action,
	type Round
} from '#lib/game/rules.ts';
import { hasStarted, inviteExpired } from '#lib/game/schedule.ts';
import { APP_TIMEZONE, dateInZone, timeInZone, zonedToUtc } from '#lib/time.ts';
import { db, schema } from './db/index.ts';
import type { NotificationType } from './db/schema.ts';
import { ping } from './bus.ts';
import { areFriends } from './friends.ts';
import { notify } from './notify.ts';
import { markSeen, seenIds, watchlistOf } from './watchlist.ts';

const { night, nightMember, movie, user } = schema;

export type Night = typeof night.$inferSelect;

/** A refused move; routes turn it into a form error with this message. */
export class NightError extends Error {
	constructor(
		message: string,
		public status = 400
	) {
		super(message);
	}
}

/** Statuses of a night that hasn't happened or been settled yet. */
export const OPEN_STATUSES = ['invited', 'accepted'] as const;

export function membersOf(nightId: string): string[] {
	return db
		.select({ id: nightMember.userId })
		.from(nightMember)
		.where(eq(nightMember.nightId, nightId))
		.all()
		.map((r) => r.id);
}

/**
 * Cancels `userId`'s open nights (only those shared with `withUserId`, when given) and notifies
 * the other members. Used by unlinking friends and deleting an account.
 */
export function cancelOpenNights(userId: string, withUserId?: string) {
	const mine = db
		.select({ id: night.id })
		.from(night)
		.innerJoin(nightMember, eq(nightMember.nightId, night.id))
		.where(and(eq(nightMember.userId, userId), inArray(night.status, [...OPEN_STATUSES])))
		.all()
		.map((r) => r.id);
	for (const id of mine) {
		const members = membersOf(id);
		if (withUserId && !members.includes(withUserId)) continue;
		db.update(night).set({ status: 'cancelled' }).where(eq(night.id, id)).run();
		notify(members, { type: 'night_cancelled', nightId: id, actorId: userId });
		ping(members, 'night');
	}
}

const nameOf = (id: string | null) =>
	(id && db.select({ name: user.name }).from(user).where(eq(user.id, id)).get()?.name) || 'Someone';

const titleOf = (id: string | null) =>
	(id &&
		db
			.select({ title: movie.title })
			.from(movie)
			.where(eq(movie.id, Number(id)))
			.get()?.title) ||
	'a movie';

/** Every night `userId` is a member of. */
export function nightsOf(userId: string): Night[] {
	return db
		.select({ n: night })
		.from(night)
		.innerJoin(nightMember, eq(nightMember.nightId, night.id))
		.where(eq(nightMember.userId, userId))
		.all()
		.map((r) => r.n);
}

/** Nights the two users share, for whose-turn history. */
export function pairNights(a: string, b: string): Night[] {
	const theirs = new Set(nightsOf(b).map((n) => n.id));
	return nightsOf(a).filter((n) => theirs.has(n.id));
}

/** Marks invites nobody accepted as expired once their day is over. Cheap; called on reads too. */
export function expireStale(now = new Date()) {
	const stale = db
		.select({ id: night.id, startsAt: night.startsAt })
		.from(night)
		// Undated invites have no day to run out on.
		.where(and(eq(night.status, 'invited'), eq(night.undated, false)))
		.all()
		.filter((n) => inviteExpired(n.startsAt, now))
		.map((n) => n.id);
	if (!stale.length) return;
	db.update(night).set({ status: 'expired' }).where(inArray(night.id, stale)).run();
	for (const id of stale) ping(membersOf(id), 'night');
}

/** The night plus its members, or a 404 when `userId` isn't one of them. */
export function nightFor(nightId: string, userId: string) {
	const n = db.select().from(night).where(eq(night.id, nightId)).get();
	const members = n ? membersOf(n.id) : [];
	if (!n || !members.includes(userId)) throw new NightError('Movie night not found.', 404);
	return { night: n, members, other: members.find((m) => m !== userId) ?? null };
}

function save(n: Night, members: string[], patch: Partial<Night>) {
	db.update(night).set(patch).where(eq(night.id, n.id)).run();
	ping(members, 'night');
}

function tell(
	members: string[],
	actorId: string,
	type: NotificationType,
	nightId: string,
	data?: Record<string, string>
) {
	notify(members, { type, nightId, actorId, data });
}

/** Runs a move through the rules; a broken rule becomes a NightError with its message. */
function apply(round: Round, action: Action): Round {
	try {
		return play(round, action);
	} catch (e) {
		if (e instanceof RuleError) throw new NightError(e.message);
		throw e;
	}
}

/** Movies the picker may deal into `n`, and why some are missing. */
export function poolFor(n: Night, pickerId: string, otherId: string | null) {
	const others = nightsOf(pickerId).filter(
		(o) => o.id !== n.id && (o.status === 'invited' || o.status === 'accepted')
	);
	const locked = lockedIds(others);
	const friendSeen = otherId ? seenIds(otherId) : new Set<number>();
	const list = watchlistOf(pickerId);
	// A themed night deals only its genre: hand picks, random draws and Joker replacements all come from here.
	const watchlist = n.genre ? list.filter((m) => m.genres.includes(n.genre!)) : list;
	return { watchlist, locked, friendSeen };
}

/** A themed night needs a full hand of that genre on the picker's watchlist. */
function checkTheme(genre: string | null, pickerId: string) {
	if (!genre) return;
	const count = watchlistOf(pickerId).filter((m) => m.genres.includes(genre)).length;
	if (count < HAND_SIZE) {
		throw new NightError(
			`${nameOf(pickerId)} has only ${count} ${genre} movie${count === 1 ? '' : 's'} on their watchlist. A ${genre} night needs ${HAND_SIZE}.`
		);
	}
}

export function pickerNote(n: Night): string | null {
	if (!n.suggestedPickerId || n.pickerId === n.suggestedPickerId) return null;
	return `${nameOf(n.pickerId)} is the picker, but it was ${nameOf(n.suggestedPickerId)}'s turn.`;
}

/** Validates a date (and optional time) in the app zone; returns the UTC start. */
function schedule(date: string, time: string | undefined, now: Date): Date {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new NightError('Pick a date.');
	if (time && !/^\d{2}:\d{2}$/.test(time)) throw new NightError('That time doesn’t look right.');
	if (date < dateInZone(now, APP_TIMEZONE)) throw new NightError('That date has passed.');
	const startsAt = zonedToUtc(date, time);
	// The regexes pass 2026-02-31 or 24:30, which Date would roll over silently; DST gaps fail here too.
	if (dateInZone(startsAt) !== date || (time && timeInZone(startsAt) !== time)) {
		throw new NightError('That date or time doesn’t exist.');
	}
	if (time && startsAt < now) throw new NightError('That time has passed.');
	return startsAt;
}

export function createNight(
	creatorId: string,
	input: {
		friendId: string;
		/** Omitted for an undated "next movie night". */
		date?: string;
		time?: string;
		pickerId: string;
		genre?: string;
	},
	now = new Date()
): string {
	const { friendId, pickerId } = input;
	const genre = input.genre || null;
	if (!areFriends(creatorId, friendId))
		throw new NightError('You can only plan nights with friends.');
	if (pickerId !== creatorId && pickerId !== friendId) throw new NightError('Choose who picks.');
	// Only an absent date means undated; a blank one is a form missing its date.
	const when = input.date !== undefined ? schedule(input.date, input.time || undefined, now) : null;
	checkTheme(genre, pickerId);
	// Undated: the creation time stands in, so hasStarted and the picker history order just work.
	const startsAt = when ?? now;

	const members: [string, string] = [creatorId, friendId];
	const suggested = suggestPicker(members, creatorId, pairNights(creatorId, friendId), startsAt);
	const id = db.transaction((tx) => {
		const row = tx
			.insert(night)
			.values({
				createdBy: creatorId,
				startsAt,
				hasTime: !!input.time && !!when,
				undated: !when,
				genre,
				pickerId,
				suggestedPickerId: suggested,
				round: newRound()
			})
			.returning({ id: night.id })
			.get();
		tx.insert(nightMember)
			.values(members.map((userId) => ({ nightId: row.id, userId })))
			.run();
		return row.id;
	});
	const n = db.select().from(night).where(eq(night.id, id)).get()!;
	const note = pickerNote(n);
	tell(members, creatorId, 'night_invite', id, note ? { pickerNote: note } : undefined);
	return id;
}

/** The invitee's answer to an invite. */
export function respond(nightId: string, userId: string, accept: boolean) {
	expireStale();
	const { night: n, members } = nightFor(nightId, userId);
	if (n.status !== 'invited') throw new NightError('This invite is no longer open.');
	if (n.createdBy === userId) throw new NightError('Your friend answers this invite.');
	save(n, members, { status: accept ? 'accepted' : 'declined' });
	tell(members, userId, accept ? 'night_accepted' : 'night_declined', n.id);
	if (accept && n.pickerId)
		notify([n.pickerId], { type: 'your_turn', nightId: n.id, actorId: userId });
}

export function changePicker(nightId: string, userId: string, pickerId: string) {
	const { night: n, members } = nightFor(nightId, userId);
	if (n.status !== 'invited' && n.status !== 'accepted')
		throw new NightError('This night is over.');
	if (n.round.phase !== 'dealing')
		throw new NightError('The picker is fixed once movies are dealt.');
	if (!members.includes(pickerId)) throw new NightError('Choose who picks.');
	if (pickerId === n.pickerId) return;
	checkTheme(n.genre, pickerId);
	save(n, members, { pickerId });
	tell(members, userId, 'picker_changed', n.id, { picker: nameOf(pickerId) });
}

/** Game moves need an accepted night and the right seat: the picker deals, the other chooses. */
function seat(nightId: string, userId: string, as: 'picker' | 'chooser') {
	const found = nightFor(nightId, userId);
	const n = found.night;
	if (n.status !== 'accepted') {
		throw new NightError(
			n.status === 'invited' ? 'Wait for the invite to be accepted.' : 'This night is over.'
		);
	}
	const isPicker = n.pickerId === userId;
	if (as === 'picker' && !isPicker) throw new NightError('Only the picker can deal.');
	if (as === 'chooser' && isPicker) throw new NightError('The other person chooses.');
	return found;
}

export function deal(
	nightId: string,
	userId: string,
	input: { mode: 'hand'; movies: number[] } | { mode: 'random'; filters?: MovieFilters },
	rng = Math.random
) {
	const { night: n, members, other } = seat(nightId, userId, 'picker');
	const { watchlist, locked, friendSeen } = poolFor(n, userId, other);
	let ids: number[];
	if (input.mode === 'hand') {
		const allowed = new Set(dealPool(watchlist, { round: n.round, locked }).map((m) => m.id));
		if (input.movies.some((id) => !allowed.has(id))) {
			throw new NightError('One of those movies can’t be dealt tonight.');
		}
		ids = input.movies;
	} else {
		const pool = dealPool(watchlist, {
			round: n.round,
			locked,
			friendSeen,
			filters: input.filters
		});
		if (pool.length < HAND_SIZE) {
			throw new NightError(
				`Only ${pool.length} movie${pool.length === 1 ? '' : 's'} fit. Loosen the filters or add more to your watchlist.`
			);
		}
		ids = draw(pool, HAND_SIZE, rng).map((m) => m.id);
	}
	const round = apply(n.round, { type: 'deal', movies: ids.map(String) });
	save(n, members, {
		round,
		mode: input.mode,
		filters: input.mode === 'random' ? (input.filters ?? null) : null
	});
	tell(members, userId, 'dealt', n.id);
}

export function veto(nightId: string, userId: string, movieId: number) {
	const { night: n, members } = seat(nightId, userId, 'chooser');
	const round = apply(n.round, { type: 'joker', movie: String(movieId) });
	// Refuse a Joker nobody could answer, or the night would wait forever for a replacement.
	if (!replacementPool(n, round, n.pickerId!, userId).length) {
		throw new NightError('There’s nothing left to replace it with, so pick one of these.');
	}
	save(n, members, { round });
	tell(members, userId, 'joker', n.id, { movie: titleOf(round.jokered) });
}

/** What can fill the vetoed slot: the deal's mode decides whether seen and filters apply. */
function replacementPool(n: Night, round: Round, pickerId: string, otherId: string | null) {
	const { watchlist, locked, friendSeen } = poolFor(n, pickerId, otherId);
	return n.mode === 'random'
		? dealPool(watchlist, { round, locked, friendSeen, filters: n.filters ?? undefined })
		: dealPool(watchlist, { round, locked });
}

/** Fills the vetoed slot the way the night was dealt: by hand, or one more random draw. */
export function replace(
	nightId: string,
	userId: string,
	movieId: number | null,
	rng = Math.random
) {
	const { night: n, members, other } = seat(nightId, userId, 'picker');
	let id: number;
	if (n.mode === 'random') {
		const [m] = draw(replacementPool(n, n.round, userId, other), 1, rng);
		if (!m) throw new NightError('No movie left to draw. Add more to your watchlist.');
		id = m.id;
	} else {
		const allowed = replacementPool(n, n.round, userId, other);
		if (movieId === null || !allowed.some((m) => m.id === movieId)) {
			throw new NightError('That movie can’t be dealt tonight.');
		}
		id = movieId;
	}
	const round = apply(n.round, { type: 'replace', movie: String(id) });
	save(n, members, { round });
	tell(members, userId, 'replaced', n.id);
}

export function pick(nightId: string, userId: string, movieId: number) {
	const { night: n, members } = seat(nightId, userId, 'chooser');
	// The same movie can be on two tables; only one night may pick it.
	if (poolFor(n, n.pickerId!, userId).locked.has(movieId)) {
		throw new NightError('That movie is already the pick for another night. Choose another.');
	}
	const round = apply(n.round, { type: 'pick', movie: String(movieId) });
	save(n, members, { round });
	tell(members, userId, 'picked', n.id, { movie: titleOf(round.pick) });
}

export function markWatched(nightId: string, userId: string, now = new Date()) {
	const { night: n, members } = nightFor(nightId, userId);
	if (n.status !== 'accepted' || !n.round.pick)
		throw new NightError('Nothing was picked for this night.');
	if (!hasStarted(n.startsAt, now)) throw new NightError('The night hasn’t started yet.');
	markSeen(members, Number(n.round.pick), n.id);
	save(n, members, { status: 'watched' });
}

export function cancelNight(nightId: string, userId: string) {
	const { night: n, members } = nightFor(nightId, userId);
	if (n.status !== 'invited' && n.status !== 'accepted')
		throw new NightError('This night is already settled.');
	save(n, members, { status: 'cancelled' });
	tell(members, userId, 'night_cancelled', n.id);
}

/** Movie rows by id, for the table and the reveal. */
export function moviesById(ids: (string | number | null)[]) {
	const nums = [...new Set(ids.filter((i) => i !== null).map(Number))];
	if (!nums.length) return {};
	return Object.fromEntries(
		db
			.select()
			.from(movie)
			.where(inArray(movie.id, nums))
			.all()
			.map((m) => [m.id, m])
	);
}

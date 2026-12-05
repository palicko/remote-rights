import { endOfNightDay } from '#lib/time.ts';
import { friendsOf } from '#lib/server/friends.ts';
import { expireStale, membersOf, moviesById, nightsOf } from '#lib/server/nights.ts';
import { watchlistOf } from '#lib/server/watchlist.ts';
import { db, schema } from '#lib/server/db/index.ts';
import { inArray } from 'drizzle-orm';

const ROW = 16;

export const load = ({ locals }) => {
	const me = locals.user!.id;
	expireStale();
	const now = new Date();
	const open = nightsOf(me)
		.filter((n) => n.status === 'invited' || n.status === 'accepted')
		.sort((a, b) => +a.undated - +b.undated || a.startsAt.getTime() - b.startsAt.getTime());

	const otherIds = new Map(open.map((n) => [n.id, membersOf(n.id).find((m) => m !== me) ?? null]));
	const ids = [...new Set([...otherIds.values()].filter((v): v is string => !!v))];
	const people = Object.fromEntries(
		(ids.length
			? db
					.select({ id: schema.user.id, name: schema.user.name, avatar: schema.user.avatar })
					.from(schema.user)
					.where(inArray(schema.user.id, ids))
					.all()
			: []
		).map((u) => [u.id, u])
	);
	const picks = moviesById(open.map((n) => n.round.pick));

	const nights = open.map((n) => {
		const pick = n.round.pick ? picks[Number(n.round.pick)] : null;
		return {
			id: n.id,
			startsAt: n.startsAt,
			hasTime: n.hasTime,
			undated: n.undated,
			genre: n.genre,
			status: n.status,
			phase: n.round.phase,
			iPick: n.pickerId === me,
			iCreated: n.createdBy === me,
			past: !n.undated && now >= endOfNightDay(n.startsAt),
			other: people[otherIds.get(n.id) ?? ''] ?? null,
			pick: pick
				? {
						id: pick.id,
						title: pick.title,
						year: pick.year,
						posterPath: pick.posterPath,
						backdropPath: pick.backdropPath
					}
				: null
		};
	});

	const mine = watchlistOf(me);
	const tile = (m: (typeof mine)[number]) => ({
		id: m.id,
		title: m.title,
		year: m.year,
		posterPath: m.posterPath,
		backdropPath: m.backdropPath,
		rating: m.rating,
		runtime: m.runtime,
		genres: m.genres,
		tagline: m.tagline,
		favorite: m.favorite
	});
	// shortcut: rows for the first 3 friends only; a carousel of friends when someone has many.
	const friends = friendsOf(me)
		.slice(0, 3)
		.map((f) => {
			const theirs = watchlistOf(f.id);
			const theirIds = new Set(theirs.map((m) => m.id));
			return {
				...f,
				shared: mine.filter((m) => theirIds.has(m.id)).map(tile),
				watchlist: theirs.slice(0, ROW).map(tile)
			};
		});

	// Changes daily, not on every reload: SSE pings reload data and a jumping hero is jarring.
	const day = Math.floor(Date.now() / 86_400_000);
	const pairs = friends.flatMap((f) => f.shared.map((movie) => ({ movie, friend: f })));
	const spotlight = pairs.length ? pairs[day % pairs.length] : null;

	return {
		nights,
		// Spotlight drew from the full overlap; the row itself is capped like the others.
		friends: friends.map((f) => ({ ...f, shared: f.shared.slice(0, ROW) })),
		hasFriends: friends.length > 0,
		mine: mine.slice(0, ROW).map(tile),
		mineCount: mine.length,
		spotlight: spotlight && {
			movie: spotlight.movie,
			friend: {
				id: spotlight.friend.id,
				name: spotlight.friend.name,
				avatar: spotlight.friend.avatar
			}
		}
	};
};

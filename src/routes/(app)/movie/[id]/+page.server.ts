import { error } from '@sveltejs/kit';
import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.ts';
import { friendsOf } from '#lib/server/friends.ts';
import { movieActions } from '#lib/server/movie-actions.ts';
import { ensureMovie, TmdbError } from '#lib/server/tmdb/index.ts';

export const load = async ({ locals, params }) => {
	const id = Number(params.id);
	if (!Number.isSafeInteger(id) || id <= 0) error(404, 'Movie not found.');
	const movie = await ensureMovie(id).catch((e) => {
		if (e instanceof TmdbError && e.message.startsWith('Not found')) error(404, 'Movie not found.');
		console.error('[movie]', e);
		error(502, 'Couldn’t reach TMDB. Try again in a moment.');
	});

	const me = locals.user!.id;
	const item = db
		.select({ favorite: schema.watchlistItem.favorite })
		.from(schema.watchlistItem)
		.where(and(eq(schema.watchlistItem.userId, me), eq(schema.watchlistItem.movieId, id)))
		.get();
	const seen = !!db
		.select({ at: schema.watched.watchedAt })
		.from(schema.watched)
		.where(and(eq(schema.watched.userId, me), eq(schema.watched.movieId, id)))
		.get();

	const friends = friendsOf(me);
	const ids = friends.map((f) => f.id);
	const who = (rows: { userId: string }[]) =>
		friends.filter((f) => rows.some((r) => r.userId === f.id)).map((f) => f.name);
	const friendsSeen = ids.length
		? who(
				db
					.select({ userId: schema.watched.userId })
					.from(schema.watched)
					.where(and(eq(schema.watched.movieId, id), inArray(schema.watched.userId, ids)))
					.all()
			)
		: [];
	const friendsWant = ids.length
		? who(
				db
					.select({ userId: schema.watchlistItem.userId })
					.from(schema.watchlistItem)
					.where(
						and(eq(schema.watchlistItem.movieId, id), inArray(schema.watchlistItem.userId, ids))
					)
					.all()
			)
		: [];

	return {
		movie,
		inWatchlist: !!item,
		favorite: item?.favorite ?? false,
		seen,
		friendsSeen,
		friendsWant
	};
};

export const actions = movieActions;

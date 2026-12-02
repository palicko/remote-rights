import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.ts';
import { areFriends } from '#lib/server/friends.ts';
import { movieActions } from '#lib/server/movie-actions.ts';
import { seenIds, watchlistIds, watchlistOf } from '#lib/server/watchlist.ts';

export const load = ({ locals, params }) => {
	const me = locals.user!.id;
	if (params.id === me || !areFriends(me, params.id)) error(404, 'Not found.');
	const friend = db
		.select({ id: schema.user.id, name: schema.user.name, avatar: schema.user.avatar })
		.from(schema.user)
		.where(eq(schema.user.id, params.id))
		.get();
	if (!friend) error(404, 'Not found.');
	const mine = watchlistIds(me);
	const seen = seenIds(me);
	return {
		friend,
		// Their favorites are their business; tiles show only my own state.
		movies: watchlistOf(friend.id).map((m) => ({
			...m,
			favorite: false,
			mine: mine.has(m.id),
			seen: seen.has(m.id)
		}))
	};
};

export const actions = {
	add: async (event) => {
		// Friends only; the id itself needs no check, search can add any movie anyway.
		if (!areFriends(event.locals.user!.id, event.params.id)) error(404, 'Not found.');
		return movieActions.add(event);
	}
};

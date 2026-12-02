import { error, fail, type RequestEvent } from '@sveltejs/kit';
import { ensureMovie, TmdbError } from './tmdb/index.ts';
import {
	addToWatchlist,
	markSeen,
	removeFromWatchlist,
	setFavorite,
	unmarkSeen
} from './watchlist.ts';

// Form actions shared by every page that shows movie buttons. Each form posts the TMDB `id`.

async function read({ request, locals }: RequestEvent) {
	const form = await request.formData();
	const id = Number(form.get('id'));
	if (!Number.isSafeInteger(id) || id <= 0) error(400, 'Bad movie id.');
	return { id, me: locals.user!.id, form };
}

/** Caches the movie first: watchlist and history rows reference the movie table. */
async function cache(id: number) {
	try {
		await ensureMovie(id);
		return null;
	} catch (e) {
		const message =
			e instanceof TmdbError ? e.message : 'Couldn’t reach TMDB. Try again in a moment.';
		return fail(502, { id, message });
	}
}

export const movieActions = {
	add: async (event: RequestEvent) => {
		const { id, me } = await read(event);
		const failed = await cache(id);
		if (failed) return failed;
		addToWatchlist(me, [id]);
	},
	remove: async (event: RequestEvent) => {
		const { id, me } = await read(event);
		removeFromWatchlist(me, id);
	},
	favorite: async (event: RequestEvent) => {
		const { id, me, form } = await read(event);
		setFavorite(me, id, form.get('favorite') === '1');
	},
	seen: async (event: RequestEvent) => {
		const { id, me } = await read(event);
		const failed = await cache(id);
		if (failed) return failed;
		markSeen([me], id);
	},
	unseen: async (event: RequestEvent) => {
		const { id, me } = await read(event);
		unmarkSeen(me, id);
	}
};

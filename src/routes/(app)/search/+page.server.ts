import { movieActions } from '#lib/server/movie-actions.ts';
import { searchMovies, TmdbError, type SearchHit } from '#lib/server/tmdb/index.ts';
import { seenIds, watchlistIds } from '#lib/server/watchlist.ts';

export const load = async ({ locals, url }) => {
	const q = url.searchParams.get('q')?.trim().slice(0, 100) ?? '';
	let results: SearchHit[] = [];
	let message: string | null = null;
	if (q) {
		try {
			results = await searchMovies(q);
		} catch (e) {
			console.error('[search]', e);
			message =
				e instanceof TmdbError
					? 'TMDB didn’t answer properly. Try again in a moment.'
					: 'Couldn’t reach TMDB. Try again in a moment.';
		}
	}
	const me = locals.user!.id;
	const mine = watchlistIds(me);
	const seen = seenIds(me);
	return {
		q,
		message,
		results: results.map((r) => ({ ...r, inWatchlist: mine.has(r.id), seen: seen.has(r.id) }))
	};
};

export const actions = { add: movieActions.add, seen: movieActions.seen };

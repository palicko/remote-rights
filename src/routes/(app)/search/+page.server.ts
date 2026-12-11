import { filtersFromParams } from '#lib/filters.ts';
import { movieActions } from '#lib/server/movie-actions.ts';
import { discoverMovies, searchMovies, TmdbError, type SearchHit } from '#lib/server/tmdb/index.ts';
import { seenIds, watchlistIds } from '#lib/server/watchlist.ts';
import { browseSortFromParam } from '#lib/tmdb-genres.ts';

export const load = async ({ locals, url }) => {
	const q = url.searchParams.get('q')?.trim().slice(0, 100) ?? '';
	// No query: browse TMDB's catalog with the watchlist's filters instead.
	const filters = filtersFromParams(url.searchParams);
	const sort = browseSortFromParam(url.searchParams.get('sort'));
	let results: SearchHit[] = [];
	let page = 1;
	let totalPages = 0;
	let message: string | null = null;
	try {
		if (q) results = await searchMovies(q);
		else
			({ results, page, totalPages } = await discoverMovies(
				filters,
				sort,
				Number(url.searchParams.get('page'))
			));
	} catch (e) {
		console.error('[search]', e);
		message =
			e instanceof TmdbError
				? 'TMDB didn’t answer properly. Try again in a moment.'
				: 'Couldn’t reach TMDB. Try again in a moment.';
	}
	const me = locals.user!.id;
	const mine = watchlistIds(me);
	const seen = seenIds(me);
	const unseen = !q && url.searchParams.has('unseen');
	// shortcut: hides seen movies per TMDB page, so pages can come out short or empty; fill pages from the next ones if heavy raters complain.
	const shown = unseen ? results.filter((r) => !seen.has(r.id)) : results;
	return {
		q,
		message,
		browse: q
			? null
			: { filters, sort, page, totalPages, unseen, hidden: results.length - shown.length },
		results: shown.map((r) => ({ ...r, inWatchlist: mine.has(r.id), seen: seen.has(r.id) }))
	};
};

export const actions = { add: movieActions.add, seen: movieActions.seen };

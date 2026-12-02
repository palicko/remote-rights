import { applyFilters, filterOptions, filtersFromParams } from '#lib/filters.ts';
import { watchlistOf } from '#lib/server/watchlist.ts';

export const load = ({ locals, url }) => {
	const list = watchlistOf(locals.user!.id);
	const filters = filtersFromParams(url.searchParams);
	const filtering = Object.values(filters).some((v) => v !== undefined);
	const favorites = list.filter((m) => m.favorite);
	// Changes daily, not on every reload: SSE pings reload data and a jumping hero is jarring.
	const pool = favorites.length ? favorites : list;
	const day = Math.floor(Date.now() / 86_400_000);
	const hero = pool.length ? pool[day % pool.length] : null;

	const byGenre = new Map<string, typeof list>();
	for (const m of list) for (const g of m.genres) byGenre.set(g, [...(byGenre.get(g) ?? []), m]);

	return {
		count: list.length,
		hero,
		favorites,
		recent: list.slice(0, 20),
		genres: [...byGenre].sort((a, b) => b[1].length - a[1].length),
		filters,
		filtered: filtering ? applyFilters(list, filters) : null,
		options: filterOptions(list)
	};
};

// Watchlist filters, shared by the watchlist page and the deal screen (random draws respect them too).

export interface MovieFilters {
	genre?: string;
	/** Max runtime in minutes. */
	maxRuntime?: number;
	minYear?: number;
	maxYear?: number;
	language?: string;
}

export interface Filterable {
	genres: string[];
	runtime: number | null;
	year: number | null;
	language: string | null;
}

export function applyFilters<T extends Filterable>(movies: T[], f: MovieFilters): T[] {
	return movies.filter(
		(m) =>
			(!f.genre || m.genres.includes(f.genre)) &&
			(!f.maxRuntime || (m.runtime ?? 0) <= f.maxRuntime) &&
			(!f.minYear || (m.year ?? 0) >= f.minYear) &&
			(!f.maxYear || (m.year ?? 9999) <= f.maxYear) &&
			(!f.language || m.language === f.language)
	);
}

/** Filters from URL search params (`genre`, `maxRuntime`, `minYear`, `maxYear`, `lang`). */
export function filtersFromParams(p: URLSearchParams): MovieFilters {
	const num = (k: string) => Number(p.get(k)) || undefined;
	return {
		genre: p.get('genre') || undefined,
		maxRuntime: num('maxRuntime'),
		minYear: num('minYear'),
		maxYear: num('maxYear'),
		language: p.get('lang') || undefined
	};
}

/** Genres and languages present in a list, for the filter dropdowns. */
export function filterOptions(movies: Filterable[]) {
	const genres = [...new Set(movies.flatMap((m) => m.genres))].sort();
	const languages = [
		...new Set(movies.map((m) => m.language).filter((l): l is string => !!l))
	].sort();
	return { genres, languages };
}

export const SORTS = {
	added: 'Recently added',
	rating: 'Rating',
	newest: 'Newest',
	oldest: 'Oldest',
	title: 'Title A–Z'
} as const;
export type Sort = keyof typeof SORTS;

export const sortFromParam = (v: string | null): Sort | null =>
	v && Object.hasOwn(SORTS, v) ? (v as Sort) : null;

/** Sorted copy. `added` keeps the incoming order (the watchlist comes newest first); unknown values sort last. */
export function sortMovies<T extends { title: string; year: number | null; rating: number | null }>(
	movies: T[],
	sort: Sort
): T[] {
	if (sort === 'added') return [...movies];
	const last = (v: number | null, dir: 1 | -1) => (v === null ? Infinity : dir * v);
	// Infinity - Infinity is NaN, which is falsy, so two unknowns fall through to the title.
	const by: Record<Exclude<Sort, 'added'>, (a: T, b: T) => number> = {
		rating: (a, b) => last(a.rating, -1) - last(b.rating, -1),
		newest: (a, b) => last(a.year, -1) - last(b.year, -1),
		oldest: (a, b) => last(a.year, 1) - last(b.year, 1),
		title: () => 0
	};
	return [...movies].sort((a, b) => by[sort](a, b) || a.title.localeCompare(b.title));
}

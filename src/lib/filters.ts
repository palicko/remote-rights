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

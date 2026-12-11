// TMDB movie genre ids (GET /genre/movie/list, English names as movie details return them).
// They have not changed in years; a new genre would only be missing from Browse.
export const TMDB_GENRES: Record<string, number> = {
	Action: 28,
	Adventure: 12,
	Animation: 16,
	Comedy: 35,
	Crime: 80,
	Documentary: 99,
	Drama: 18,
	Family: 10751,
	Fantasy: 14,
	History: 36,
	Horror: 27,
	Music: 10402,
	Mystery: 9648,
	Romance: 10749,
	'Science Fiction': 878,
	'TV Movie': 10770,
	Thriller: 53,
	War: 10752,
	Western: 37
};

/** Original languages offered in Browse. */
export const BROWSE_LANGUAGES = 'en fr de es it ja ko zh hi sv da no cs sk pl ru pt'.split(' ');

export const BROWSE_SORTS = {
	popular: 'Popular',
	rating: 'Rating',
	newest: 'Newest',
	oldest: 'Oldest'
} as const;
export type BrowseSort = keyof typeof BROWSE_SORTS;

export const browseSortFromParam = (v: string | null): BrowseSort =>
	v && Object.hasOwn(BROWSE_SORTS, v) ? (v as BrowseSort) : 'popular';

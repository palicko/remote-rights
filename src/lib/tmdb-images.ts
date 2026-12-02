/** TMDB image URL, or a painted placeholder when the movie has no image. */
export function tmdbImage(
	path: string | null | undefined,
	size: 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original' = 'w342'
): string {
	return path ? `https://image.tmdb.org/t/p/${size}${path}` : '/art/texture-grime.webp';
}

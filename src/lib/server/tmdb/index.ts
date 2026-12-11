import { eq } from 'drizzle-orm';
import { TMDB_TOKEN } from '$app/env/private';
import { db, schema } from '../db/index.ts';
import type { Providers } from '../db/schema.ts';
import { applyFilters, sortMovies, type MovieFilters } from '#lib/filters.ts';
import { TMDB_GENRES, type BrowseSort } from '#lib/tmdb-genres.ts';
import fixtures from './fixtures.json' with { type: 'json' };

export type MovieRow = typeof schema.movie.$inferSelect;
type MovieInsert = typeof schema.movie.$inferInsert;

export interface SearchHit {
	id: number;
	title: string;
	year: number | null;
	posterPath: string | null;
	rating: number | null;
	overview: string;
}

const REGION = 'SK';
const DETAILS_MAX_AGE = 30 * 86_400_000;
const PROVIDERS_MAX_AGE = 7 * 86_400_000;
const FIXTURES = TMDB_TOKEN === 'fixtures';

export class TmdbError extends Error {}

async function api<T>(path: string, params: Record<string, string> = {}): Promise<T> {
	const url = new URL(`https://api.themoviedb.org/3${path}`);
	url.search = new URLSearchParams({ language: 'en-US', ...params }).toString();
	let res: Response;
	for (let attempt = 0; ; attempt++) {
		res = await fetch(url, {
			headers: { Authorization: `Bearer ${TMDB_TOKEN}`, Accept: 'application/json' },
			signal: AbortSignal.timeout(10_000)
		});
		// Rate limited (big imports): wait as told, a few times, before giving up on the row.
		if (res.status !== 429 || attempt === 3) break;
		const wait = Number(res.headers.get('retry-after')) || 2 ** attempt;
		await new Promise((r) => setTimeout(r, Math.min(wait, 10) * 1000));
	}
	if (res.status === 404) throw new TmdbError('Not found on TMDB.');
	if (!res.ok) throw new TmdbError(`TMDB answered ${res.status}.`);
	return res.json() as Promise<T>;
}

const yearOf = (date?: string | null) => (date ? Number(date.slice(0, 4)) || null : null);

type TmdbHit = {
	id: number;
	title: string;
	release_date?: string;
	poster_path: string | null;
	vote_average?: number;
	overview?: string;
};
const toHit = (r: TmdbHit): SearchHit => ({
	id: r.id,
	title: r.title,
	year: yearOf(r.release_date),
	posterPath: r.poster_path,
	rating: r.vote_average ?? null,
	overview: r.overview ?? ''
});
const fixtureHit = (m: MovieInsert): SearchHit => ({
	id: m.id!,
	title: m.title,
	year: m.year ?? null,
	posterPath: m.posterPath ?? null,
	rating: m.rating ?? null,
	overview: m.overview ?? ''
});

export async function searchMovies(query: string): Promise<SearchHit[]> {
	const q = query.trim();
	if (!q) return [];
	if (FIXTURES)
		return (fixtures as MovieInsert[])
			.filter((m) => m.title.toLowerCase().includes(q.toLowerCase()))
			.map(fixtureHit);
	const data = await api<{ results: TmdbHit[] }>('/search/movie', {
		query: q,
		include_adult: 'false'
	});
	return data.results.map(toHit);
}

/** TMDB serves at most 500 pages of any listing. */
const MAX_PAGES = 500;
const PAGE_SIZE = 20;

/** One page of TMDB's catalog, filtered and sorted. Feature length (60+ min) with enough votes to matter. */
export async function discoverMovies(
	f: MovieFilters,
	sort: BrowseSort,
	page: number
): Promise<{ results: SearchHit[]; page: number; totalPages: number }> {
	page = Math.min(Math.max(1, Math.floor(page) || 1), MAX_PAGES);
	if (FIXTURES) {
		const all = sortMovies(applyFilters(fixtures, f), sort === 'popular' ? 'added' : sort);
		return {
			results: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(fixtureHit),
			page,
			totalPages: Math.ceil(all.length / PAGE_SIZE)
		};
	}
	const today = new Date().toISOString().slice(0, 10);
	const params: Record<string, string> = {
		include_adult: 'false',
		include_video: 'false',
		page: String(page),
		sort_by: {
			popular: 'popularity.desc',
			rating: 'vote_average.desc',
			newest: 'primary_release_date.desc',
			oldest: 'primary_release_date.asc'
		}[sort],
		// A 10/10 from three voters would top "Rating"; elsewhere this just drops obscure entries.
		'vote_count.gte': sort === 'rating' ? '300' : '20',
		'with_runtime.gte': '60',
		// No unreleased movies, even when sorting by newest.
		'primary_release_date.lte':
			f.maxYear && f.maxYear < Number(today.slice(0, 4)) ? `${f.maxYear}-12-31` : today
	};
	if (f.minYear) params['primary_release_date.gte'] = `${f.minYear}-01-01`;
	if (f.maxRuntime) params['with_runtime.lte'] = String(f.maxRuntime);
	if (f.language) params.with_original_language = f.language;
	if (f.genre) {
		const id = TMDB_GENRES[f.genre];
		// An unknown genre would silently drop the filter; show nothing rather than everything.
		if (id === undefined) return { results: [], page, totalPages: 0 };
		params.with_genres = String(id);
	}
	const data = await api<{ results: TmdbHit[]; total_pages: number }>('/discover/movie', params);
	return {
		results: data.results.map(toHit),
		page,
		totalPages: Math.min(data.total_pages, MAX_PAGES)
	};
}

interface TmdbProviderList {
	link?: string;
	flatrate?: { provider_name: string; logo_path: string | null }[];
	rent?: { provider_name: string; logo_path: string | null }[];
	buy?: { provider_name: string; logo_path: string | null }[];
}

function toProviders(p: TmdbProviderList | undefined): Providers {
	const list = (l?: { provider_name: string; logo_path: string | null }[]) =>
		(l ?? []).map((x) => ({ name: x.provider_name, logo: x.logo_path }));
	return {
		link: p?.link ?? null,
		flatrate: list(p?.flatrate),
		rent: list(p?.rent),
		buy: list(p?.buy)
	};
}

async function fetchMovie(id: number): Promise<MovieInsert> {
	if (FIXTURES) {
		const m = (fixtures as MovieInsert[]).find((f) => f.id === id);
		if (!m) throw new TmdbError('Not found on TMDB.');
		return { ...m, providersAt: new Date(), fetchedAt: new Date() };
	}
	type R = {
		id: number;
		imdb_id: string | null;
		title: string;
		original_title: string;
		release_date?: string;
		runtime: number | null;
		genres: { name: string }[];
		original_language: string;
		vote_average: number;
		overview: string;
		tagline: string;
		poster_path: string | null;
		backdrop_path: string | null;
		credits?: { cast: { name: string }[]; crew: { job: string; name: string }[] };
		videos?: { results: { site: string; type: string; key: string; official: boolean }[] };
		'watch/providers'?: { results: Record<string, TmdbProviderList> };
	};
	const m = await api<R>(`/movie/${id}`, { append_to_response: 'credits,videos,watch/providers' });
	const trailers = (m.videos?.results ?? []).filter(
		(v) => v.site === 'YouTube' && v.type === 'Trailer'
	);
	return {
		id: m.id,
		imdbId: m.imdb_id || null,
		title: m.title,
		originalTitle: m.original_title,
		year: yearOf(m.release_date),
		runtime: m.runtime || null,
		genres: m.genres.map((g) => g.name),
		language: m.original_language,
		rating: m.vote_average || null,
		overview: m.overview || null,
		tagline: m.tagline || null,
		director:
			m.credits?.crew
				.filter((c) => c.job === 'Director')
				.map((c) => c.name)
				.join(', ') || null,
		cast: (m.credits?.cast ?? []).slice(0, 6).map((c) => c.name),
		trailerKey: (trailers.find((v) => v.official) ?? trailers[0])?.key ?? null,
		posterPath: m.poster_path,
		backdropPath: m.backdrop_path,
		providers: toProviders(m['watch/providers']?.results?.[REGION]),
		providersAt: new Date(),
		fetchedAt: new Date()
	};
}

/** The cached movie, fetched from TMDB when missing or stale. */
export async function ensureMovie(id: number): Promise<MovieRow> {
	const cached = db.select().from(schema.movie).where(eq(schema.movie.id, id)).get();
	const fresh =
		cached &&
		Date.now() - cached.fetchedAt.getTime() < DETAILS_MAX_AGE &&
		cached.providersAt &&
		Date.now() - cached.providersAt.getTime() < PROVIDERS_MAX_AGE;
	if (fresh) return cached;
	try {
		const row = await fetchMovie(id);
		// A TMDB merge can hand an imdb_id to a different movie id; drop it rather than fail the unique index.
		const clash =
			row.imdbId &&
			db
				.select({ id: schema.movie.id })
				.from(schema.movie)
				.where(eq(schema.movie.imdbId, row.imdbId))
				.get();
		if (clash && clash.id !== id) row.imdbId = null;
		return db
			.insert(schema.movie)
			.values(row)
			.onConflictDoUpdate({ target: schema.movie.id, set: row })
			.returning()
			.get();
	} catch (e) {
		if (cached) return cached; // stale beats nothing when TMDB is down
		throw e;
	}
}

/** TMDB id for an IMDb `tt` id, or null when it isn't a movie on TMDB. */
export async function findByImdb(imdbId: string): Promise<number | null> {
	const cached = db
		.select({ id: schema.movie.id })
		.from(schema.movie)
		.where(eq(schema.movie.imdbId, imdbId))
		.get();
	if (cached) return cached.id;
	if (FIXTURES) return (fixtures as MovieInsert[]).find((m) => m.imdbId === imdbId)?.id ?? null;
	const data = await api<{ movie_results: { id: number }[] }>(`/find/${imdbId}`, {
		external_source: 'imdb_id'
	});
	return data.movie_results[0]?.id ?? null;
}

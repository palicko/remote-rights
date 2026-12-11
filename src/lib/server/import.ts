import { eq } from 'drizzle-orm';
import { db, schema } from './db/index.ts';
import { ensureMovie, findByImdb } from './tmdb/index.ts';
import { addToWatchlist, hasSeen, importSeen, watchlistIds } from './watchlist.ts';

export interface ImportStatus {
	running: boolean;
	/** A watchlist export adds to the watchlist; a ratings export fills Watched. */
	kind: 'watchlist' | 'ratings';
	/** Movie rows in the file (after skipping non-movies). */
	total: number;
	done: number;
	added: number;
	/** Already on the watchlist or already seen; left untouched. */
	already: number;
	/** Ratings only: newly seen movies that were on the watchlist and left it. */
	leftWatchlist: number;
	skipped: number;
	notFound: number;
	/** TMDB errors; a re-import retries them. */
	failed: number;
}

// shortcut: in memory, so a restart forgets progress; re-importing the same file resumes safely.
const jobs = new Map<string, ImportStatus>();

export const importStatus = (userId: string) => jobs.get(userId) ?? null;

const cachedId = (imdbId: string) =>
	db.select({ id: schema.movie.id }).from(schema.movie).where(eq(schema.movie.imdbId, imdbId)).get()
		?.id;

/**
 * Adds movies already in the TMDB cache right away, then resolves the rest in the background.
 * Watchlist: never changes favorite or seen state; seen movies are not re-added.
 * Ratings (`ratedAt` given): unseen movies go to Watched on their rating date, off the watchlist.
 */
export function startImport(
	userId: string,
	imdbIds: string[],
	skipped: number,
	ratedAt: Map<string, Date> | null = null
): ImportStatus {
	if (jobs.get(userId)?.running)
		throw new Error('An import is still running. Wait for it to finish.');
	const s: ImportStatus = {
		running: true,
		kind: ratedAt ? 'ratings' : 'watchlist',
		total: imdbIds.length,
		done: 0,
		added: 0,
		already: 0,
		leftWatchlist: 0,
		skipped,
		notFound: 0,
		failed: 0
	};
	jobs.set(userId, s);

	const have = watchlistIds(userId);
	const place = (id: number, tt: string) => {
		// Seen is read per movie: the user may mark one seen while a long import is running.
		const seen = hasSeen(userId, id);
		if (ratedAt) {
			if (seen) s.already++;
			else {
				// shortcut: no rating date means today; IMDb always fills Date Rated.
				s.leftWatchlist += importSeen(userId, id, ratedAt.get(tt) ?? new Date());
				s.added++;
			}
		} else if (have.has(id) || seen) s.already++;
		else {
			addToWatchlist(userId, [id]);
			have.add(id);
			s.added++;
		}
	};

	const unknown: string[] = [];
	for (const tt of imdbIds) {
		const id = cachedId(tt);
		if (id === undefined) unknown.push(tt);
		else {
			place(id, tt);
			s.done++;
		}
	}

	const worker = async () => {
		for (let tt = unknown.shift(); tt; tt = unknown.shift()) {
			try {
				const id = await findByImdb(tt);
				if (id === null) s.notFound++;
				else {
					await ensureMovie(id);
					place(id, tt);
				}
			} catch (e) {
				console.error(`[import] ${tt}:`, e);
				s.failed++;
			}
			s.done++;
		}
	};
	// Checked before the workers start: they empty `unknown` synchronously up to their first await.
	if (!unknown.length) s.running = false;
	else void Promise.all(Array.from({ length: 4 }, worker)).finally(() => (s.running = false));
	return s;
}

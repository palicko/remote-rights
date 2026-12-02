import { eq } from 'drizzle-orm';
import { db, schema } from './db/index.ts';
import { ensureMovie, findByImdb } from './tmdb/index.ts';
import { addToWatchlist, seenIds, watchlistIds } from './watchlist.ts';

export interface ImportStatus {
	running: boolean;
	/** Movie rows in the file (after skipping non-movies). */
	total: number;
	done: number;
	added: number;
	/** Already on the watchlist or already seen; left untouched. */
	already: number;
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
 * Never changes favorite or seen state; seen movies are not re-added.
 */
export function startImport(userId: string, imdbIds: string[], skipped: number): ImportStatus {
	if (jobs.get(userId)?.running)
		throw new Error('An import is still running. Wait for it to finish.');
	const s: ImportStatus = {
		running: true,
		total: imdbIds.length,
		done: 0,
		added: 0,
		already: 0,
		skipped,
		notFound: 0,
		failed: 0
	};
	jobs.set(userId, s);

	const have = watchlistIds(userId);
	const place = (id: number) => {
		// Seen is read per movie: the user may mark one seen while a long import is running.
		if (have.has(id) || seenIds(userId).has(id)) s.already++;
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
			place(id);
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
					place(id);
				}
			} catch (e) {
				console.error(`[import] ${tt}:`, e);
				s.failed++;
			}
			s.done++;
		}
	};
	void Promise.all(Array.from({ length: 4 }, worker)).finally(() => (s.running = false));
	if (!unknown.length) s.running = false;
	return s;
}

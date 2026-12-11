import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from './db/index.ts';

const { movie, watchlistItem, watched } = schema;

export type WatchlistMovie = typeof movie.$inferSelect & { favorite: boolean; addedAt: Date };

/** A user's watchlist with movie metadata, newest first. */
export function watchlistOf(userId: string): WatchlistMovie[] {
	return db
		.select({ m: movie, favorite: watchlistItem.favorite, addedAt: watchlistItem.addedAt })
		.from(watchlistItem)
		.innerJoin(movie, eq(movie.id, watchlistItem.movieId))
		.where(eq(watchlistItem.userId, userId))
		.orderBy(desc(watchlistItem.addedAt))
		.all()
		.map((r) => ({ ...r.m, favorite: r.favorite, addedAt: r.addedAt }));
}

export function historyOf(userId: string) {
	return db
		.select({ m: movie, watchedAt: watched.watchedAt, nightId: watched.nightId })
		.from(watched)
		.innerJoin(movie, eq(movie.id, watched.movieId))
		.where(eq(watched.userId, userId))
		.orderBy(desc(watched.watchedAt))
		.all()
		.map((r) => ({ ...r.m, watchedAt: r.watchedAt, nightId: r.nightId }));
}

/** IDs of movies `userId` has watched. */
export function seenIds(userId: string): Set<number> {
	return new Set(
		db
			.select({ id: watched.movieId })
			.from(watched)
			.where(eq(watched.userId, userId))
			.all()
			.map((r) => r.id)
	);
}

export function watchlistIds(userId: string): Set<number> {
	return new Set(
		db
			.select({ id: watchlistItem.movieId })
			.from(watchlistItem)
			.where(eq(watchlistItem.userId, userId))
			.all()
			.map((r) => r.id)
	);
}

/** Adds to the watchlist. Keeps the existing favorite flag on re-adds (idempotent CSV imports). */
export function addToWatchlist(userId: string, movieIds: number[]) {
	if (!movieIds.length) return;
	db.insert(watchlistItem)
		.values(movieIds.map((movieId) => ({ userId, movieId })))
		.onConflictDoNothing()
		.run();
}

export function removeFromWatchlist(userId: string, movieId: number) {
	db.delete(watchlistItem)
		.where(and(eq(watchlistItem.userId, userId), eq(watchlistItem.movieId, movieId)))
		.run();
}

export function setFavorite(userId: string, movieId: number, favorite: boolean) {
	db.update(watchlistItem)
		.set({ favorite })
		.where(and(eq(watchlistItem.userId, userId), eq(watchlistItem.movieId, movieId)))
		.run();
}

/** Moves movies into each user's history and off their watchlists. */
export function markSeen(userIds: string[], movieId: number, nightId: string | null = null) {
	if (!userIds.length) return;
	db.transaction((tx) => {
		const at = new Date();
		tx.insert(watched)
			.values(userIds.map((userId) => ({ userId, movieId, nightId, watchedAt: at })))
			.onConflictDoUpdate({
				target: [watched.userId, watched.movieId],
				set: { watchedAt: at, nightId }
			})
			.run();
		tx.delete(watchlistItem)
			.where(and(inArray(watchlistItem.userId, userIds), eq(watchlistItem.movieId, movieId)))
			.run();
	});
}

export const hasSeen = (userId: string, movieId: number) =>
	!!db
		.select({ id: watched.movieId })
		.from(watched)
		.where(and(eq(watched.userId, userId), eq(watched.movieId, movieId)))
		.get();

/**
 * History from an outside source (IMDb ratings): keeps an existing watch, unlike markSeen.
 * Returns 1 when the movie also left the watchlist.
 */
export function importSeen(userId: string, movieId: number, watchedAt: Date): number {
	return db.transaction((tx) => {
		tx.insert(watched).values({ userId, movieId, watchedAt }).onConflictDoNothing().run();
		return tx
			.delete(watchlistItem)
			.where(and(eq(watchlistItem.userId, userId), eq(watchlistItem.movieId, movieId)))
			.run().changes;
	});
}

export function unmarkSeen(userId: string, movieId: number) {
	db.delete(watched)
		.where(and(eq(watched.userId, userId), eq(watched.movieId, movieId)))
		.run();
}

import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', async (original) => ({
	...(await original<object>()),
	DATABASE_PATH: ':memory:',
	SMTP_HOST: undefined,
	TMDB_TOKEN: 'fixtures'
}));

const { db, schema, runMigrations } = await import('./db/index.ts');
const { startImport } = await import('./import.ts');
const { discoverMovies } = await import('./tmdb/index.ts');
const { addToWatchlist, historyOf, markSeen, watchlistIds } = await import('./watchlist.ts');
if (db.$client.name !== ':memory:') throw new Error(`Refusing to test against ${db.$client.name}`);

const U = 'user-u';
const GODFATHER = { id: 238, imdbId: 'tt0068646', title: 'The Godfather' };
const ARRIVAL = { id: 329865, imdbId: 'tt2543164', title: 'Arrival' };
const PARASITE = { id: 496243, imdbId: 'tt6751668', title: 'Parasite' };

const finished = (s: { running: boolean }) => vi.waitFor(() => expect(s.running).toBe(false));

beforeAll(() => {
	runMigrations();
	db.insert(schema.user)
		.values({ id: U, name: 'U', email: 'u@example.com', emailVerified: true })
		.run();
	db.insert(schema.movie).values([GODFATHER, ARRIVAL, PARASITE]).run();
	addToWatchlist(U, [GODFATHER.id, ARRIVAL.id]);
	markSeen([U], PARASITE.id);
});

describe('IMDb ratings import', () => {
	it('moves rated movies to Watched on their rating date and keeps existing watches', async () => {
		const parasiteWatch = historyOf(U).find((m) => m.id === PARASITE.id)!.watchedAt;
		const ratedAt = new Map([
			[GODFATHER.imdbId, new Date('2020-01-02')],
			[PARASITE.imdbId, new Date('2010-01-01')],
			['tt0816692', new Date('2019-05-06')] // Interstellar: not cached yet, resolved via TMDB
		]);
		const s = startImport(U, [...ratedAt.keys(), 'tt9999999'], 2, ratedAt);
		await finished(s);

		expect(s).toMatchObject({
			kind: 'ratings',
			added: 2,
			already: 1,
			leftWatchlist: 1,
			notFound: 1,
			skipped: 2
		});
		expect([...watchlistIds(U)]).toEqual([ARRIVAL.id]);
		const when = Object.fromEntries(historyOf(U).map((m) => [m.id, m.watchedAt]));
		expect(when[GODFATHER.id]).toEqual(new Date('2020-01-02'));
		expect(when[157336]).toEqual(new Date('2019-05-06'));
		expect(when[PARASITE.id]).toEqual(parasiteWatch);
	});

	it('changes nothing when the same file comes again', async () => {
		const ratedAt = new Map([[GODFATHER.imdbId, new Date('2020-01-02')]]);
		const s = startImport(U, [GODFATHER.imdbId], 0, ratedAt);
		await finished(s);
		expect(s).toMatchObject({ added: 0, already: 1 });
	});
});

describe('Browse (fixtures)', () => {
	it('filters, sorts and pages the catalog', async () => {
		const r = await discoverMovies({ genre: 'Science Fiction', maxYear: 2016 }, 'rating', 1);
		expect(r.results.map((m) => m.title)).toEqual(['Interstellar', 'Her', 'Arrival']);
		expect(r.totalPages).toBe(1);
		expect((await discoverMovies({}, 'popular', 2)).results).toEqual([]);
	});
});

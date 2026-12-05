import { beforeAll, describe, expect, it, vi } from 'vitest';

// The env module is resolved from .env when vitest starts, so process.env can't redirect it.
vi.mock('$app/env/private', async (original) => ({
	...(await original<object>()),
	DATABASE_PATH: ':memory:',
	SMTP_HOST: undefined
}));

const { db, schema, runMigrations } = await import('./db/index.ts');
const nights = await import('./nights.ts');
// Never seed a real database file, whatever the env says.
if (db.$client.name !== ':memory:') throw new Error(`Refusing to test against ${db.$client.name}`);

const A = 'user-a';
const B = 'user-b';
const movie = (id: number, genres: string[]) => ({ id, title: `Movie ${id}`, genres });

beforeAll(() => {
	runMigrations();
	db.insert(schema.user)
		.values([A, B].map((id) => ({ id, name: id, email: `${id}@example.com`, emailVerified: true })))
		.run();
	db.insert(schema.friendship).values({ userA: A, userB: B }).run();
	db.insert(schema.movie)
		.values([
			movie(1, ['Horror']),
			movie(2, ['Horror', 'Comedy']),
			movie(3, ['Horror']),
			movie(4, ['Comedy']),
			movie(5, ['Drama'])
		])
		.run();
	// A has three horror movies; B has one.
	db.insert(schema.watchlistItem)
		.values([
			...[1, 2, 3, 4, 5].map((movieId) => ({ userId: A, movieId })),
			{ userId: B, movieId: 1 }
		])
		.run();
});

const get = (id: string) => nights.nightFor(id, A).night;

describe('themed nights', () => {
	it('deals only the theme genre, by hand and at random', () => {
		const id = nights.createNight(A, { friendId: B, pickerId: A, genre: 'Horror' });
		nights.respond(id, B, true);
		expect(
			nights
				.poolFor(get(id), A, B)
				.watchlist.map((m) => m.id)
				.sort()
		).toEqual([1, 2, 3]);
		expect(() => nights.deal(id, A, { mode: 'hand', movies: [1, 2, 4] })).toThrow(/can’t be dealt/);
		nights.deal(id, A, { mode: 'random' });
		expect(get(id).round.hand.map(Number).sort()).toEqual([1, 2, 3]);
		nights.cancelNight(id, A);
	});

	it('refuses a theme the picker can’t fill', () => {
		expect(() => nights.createNight(A, { friendId: B, pickerId: B, genre: 'Horror' })).toThrow(
			/only 1 Horror movie/
		);
	});
});

describe('undated nights', () => {
	it('has no date, never expires and can be marked watched any time', () => {
		const created = new Date('2026-01-10T12:00:00Z');
		const id = nights.createNight(A, { friendId: B, pickerId: A }, created);
		const n = get(id);
		expect(n.undated).toBe(true);
		expect(n.startsAt).toEqual(created);
		// The friend still hears about it, just without a date.
		const invite = db.select().from(schema.notification).all();
		expect(
			invite.some((x) => x.userId === B && x.nightId === id && x.type === 'night_invite')
		).toBe(true);
		nights.expireStale(new Date('2027-01-01T00:00:00Z'));
		expect(get(id).status).toBe('invited');
		nights.cancelNight(id, A);
	});

	it('still validates a date when one is given', () => {
		for (const date of ['soon', ''])
			expect(() => nights.createNight(A, { friendId: B, pickerId: A, date })).toThrow(
				/Pick a date/
			);
	});
});

// Dev seed: two linked test accounts with overlapping watchlists, so a movie night can be played
// locally without the invite flow. Idempotent. Usage: pnpm seed (dev server may keep running).
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from '../src/lib/server/db/schema.ts';

// Fixture movies only exist on the fixture TMDB; also keeps this off a real deployment.
if (process.env.TMDB_TOKEN !== 'fixtures') {
	console.error('Refusing to seed: TMDB_TOKEN is not "fixtures".');
	process.exit(1);
}

const path = process.env.DATABASE_PATH || 'data/app.db';
mkdirSync(dirname(path), { recursive: true });
const sqlite = new Database(path);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('busy_timeout = 5000');
sqlite.pragma('foreign_keys = ON');
const db = drizzle(sqlite, { schema });
migrate(db, { migrationsFolder: 'drizzle' });

const fixtures = JSON.parse(readFileSync('src/lib/server/tmdb/fixtures.json', 'utf8'));
const now = new Date();
for (const m of fixtures) {
	db.insert(schema.movie)
		.values({ ...m, providersAt: now, fetchedAt: now })
		.onConflictDoNothing()
		.run();
}

// Normalized like the app's login, or sign-in would miss the seeded account.
const OWNER = (process.env.OWNER_EMAIL || 'owner@example.com').trim().toLowerCase();
const FRIEND = 'friend@example.com';
if (OWNER === FRIEND) {
	console.error(`Refusing to seed: OWNER_EMAIL is the seed friend's address (${FRIEND}).`);
	process.exit(1);
}
const people = [
	{ email: OWNER, name: 'Palko', avatar: 'goggles' },
	{ email: FRIEND, name: 'Jarka', avatar: 'braids' }
];
const [a, b] = people.map(
	(p) =>
		db
			.insert(schema.user)
			.values({ ...p, emailVerified: true })
			// Names are reset to the seed's; a chosen avatar is kept.
			.onConflictDoUpdate({ target: schema.user.email, set: { name: p.name, emailVerified: true } })
			.returning()
			.get().id
);

db.insert(schema.friendship)
	.values(a < b ? { userA: a, userB: b } : { userA: b, userB: a })
	.onConflictDoNothing()
	.run();

// Overlap on purpose: shared picks, plus one Jarka has already seen (the "seen" warning).
const lists: [string, number[]][] = [
	[a, [693134, 496243, 157336, 329865, 335984, 546554, 120467, 238]],
	[b, [496243, 329865, 129, 152601, 313369, 545611, 76341, 872585]]
];
for (const [userId, ids] of lists) {
	for (const movieId of ids) {
		db.insert(schema.watchlistItem).values({ userId, movieId }).onConflictDoNothing().run();
	}
}
db.insert(schema.watched).values({ userId: b, movieId: 238 }).onConflictDoNothing().run();

console.log(`Seeded ${path}: ${people.map((p) => `${p.name} <${p.email}>`).join(' + ')}, linked.`);

import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { DATABASE_PATH } from '$app/env/private';
import * as schema from './schema.ts';

mkdirSync(dirname(DATABASE_PATH), { recursive: true });

const sqlite = new Database(DATABASE_PATH);
// WAL is required by Litestream; busy_timeout covers its checkpoints.
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('busy_timeout = 5000');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });
export type DB = typeof db;
export { schema };

/** Runs pending migrations from ./drizzle (copied into the Docker image next to build/). */
export const runMigrations = () => migrate(db, { migrationsFolder: 'drizzle' });

import { sql } from 'drizzle-orm';
import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { MovieFilters } from '#lib/filters.ts';
import type { Round } from '#lib/game/rules.ts';

const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => integer(name, { mode: 'timestamp_ms' });
const now = (name: string) =>
	ts(name)
		.notNull()
		.$defaultFn(() => new Date());
const bool = (name: string) => integer(name, { mode: 'boolean' });

// --- Better Auth tables (shape required by its Drizzle adapter) ---

export const user = sqliteTable('user', {
	id: id(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	emailVerified: bool('email_verified').notNull().default(false),
	image: text('image'),
	avatar: text('avatar').notNull().default('goggles'),
	createdAt: now('created_at'),
	updatedAt: now('updated_at').$onUpdate(() => new Date())
});

export const session = sqliteTable(
	'session',
	{
		id: id(),
		expiresAt: ts('expires_at').notNull(),
		token: text('token').notNull().unique(),
		createdAt: now('created_at'),
		updatedAt: now('updated_at').$onUpdate(() => new Date()),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
	},
	(t) => [index('session_user_idx').on(t.userId)]
);

export const account = sqliteTable(
	'account',
	{
		id: id(),
		accountId: text('account_id').notNull(),
		providerId: text('provider_id').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accessToken: text('access_token'),
		refreshToken: text('refresh_token'),
		idToken: text('id_token'),
		accessTokenExpiresAt: ts('access_token_expires_at'),
		refreshTokenExpiresAt: ts('refresh_token_expires_at'),
		scope: text('scope'),
		password: text('password'),
		createdAt: now('created_at'),
		updatedAt: now('updated_at').$onUpdate(() => new Date())
	},
	(t) => [index('account_user_idx').on(t.userId)]
);

export const verification = sqliteTable(
	'verification',
	{
		id: id(),
		identifier: text('identifier').notNull(),
		value: text('value').notNull(),
		expiresAt: ts('expires_at').notNull(),
		createdAt: now('created_at'),
		updatedAt: now('updated_at').$onUpdate(() => new Date())
	},
	(t) => [index('verification_identifier_idx').on(t.identifier)]
);

// --- App tables ---

/** Single-use friend invite. Only the SHA-256 of the token is stored. */
export const invite = sqliteTable('invite', {
	id: id(),
	tokenHash: text('token_hash').notNull().unique(),
	createdBy: text('created_by')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	createdAt: now('created_at'),
	expiresAt: ts('expires_at').notNull(),
	/** The one new email allowed to sign up through this invite, so a forwarded link can't mint accounts. */
	signupEmail: text('signup_email'),
	usedBy: text('used_by').references(() => user.id, { onDelete: 'set null' }),
	usedAt: ts('used_at')
});

/** One row per pair, with userA < userB so a pair can't be stored twice. */
export const friendship = sqliteTable(
	'friendship',
	{
		userA: text('user_a')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		userB: text('user_b')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		createdAt: now('created_at')
	},
	(t) => [primaryKey({ columns: [t.userA, t.userB] }), index('friendship_b_idx').on(t.userB)]
);

export interface Providers {
	link: string | null;
	flatrate: { name: string; logo: string | null }[];
	rent: { name: string; logo: string | null }[];
	buy: { name: string; logo: string | null }[];
}

/** TMDB metadata cache, keyed by TMDB movie id. */
export const movie = sqliteTable('movie', {
	id: integer('id').primaryKey(),
	imdbId: text('imdb_id').unique(),
	title: text('title').notNull(),
	originalTitle: text('original_title'),
	year: integer('year'),
	runtime: integer('runtime'),
	genres: text('genres', { mode: 'json' })
		.$type<string[]>()
		.notNull()
		.default(sql`'[]'`),
	language: text('language'),
	rating: real('rating'),
	overview: text('overview'),
	tagline: text('tagline'),
	director: text('director'),
	cast: text('cast', { mode: 'json' })
		.$type<string[]>()
		.notNull()
		.default(sql`'[]'`),
	trailerKey: text('trailer_key'),
	posterPath: text('poster_path'),
	backdropPath: text('backdrop_path'),
	providers: text('providers', { mode: 'json' }).$type<Providers>(),
	providersAt: ts('providers_at'),
	fetchedAt: now('fetched_at')
});

export const watchlistItem = sqliteTable(
	'watchlist_item',
	{
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		movieId: integer('movie_id')
			.notNull()
			.references(() => movie.id),
		favorite: bool('favorite').notNull().default(false),
		addedAt: now('added_at')
	},
	(t) => [primaryKey({ columns: [t.userId, t.movieId] })]
);

/** Watched history. One row per user and movie; rewatching moves `watchedAt`. */
export const watched = sqliteTable(
	'watched',
	{
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		movieId: integer('movie_id')
			.notNull()
			.references(() => movie.id),
		watchedAt: now('watched_at'),
		nightId: text('night_id').references(() => night.id, { onDelete: 'set null' })
	},
	(t) => [primaryKey({ columns: [t.userId, t.movieId] })]
);

export type NightStatus = 'invited' | 'accepted' | 'declined' | 'expired' | 'watched' | 'cancelled';

/** A planned movie night ("session" in the spec; `session` is taken by auth). */
export const night = sqliteTable(
	'night',
	{
		id: id(),
		createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
		/** UTC. Date-only nights start at 00:00 in the app time zone. */
		startsAt: ts('starts_at').notNull(),
		hasTime: bool('has_time').notNull(),
		/** "Our next movie night": no date. startsAt holds the creation time so ordering still works. */
		undated: bool('undated').notNull().default(false),
		/** Theme: only movies of this TMDB genre can be dealt. */
		genre: text('genre'),
		pickerId: text('picker_id').references(() => user.id, { onDelete: 'set null' }),
		suggestedPickerId: text('suggested_picker_id').references(() => user.id, {
			onDelete: 'set null'
		}),
		status: text('status').$type<NightStatus>().notNull().default('invited'),
		mode: text('mode').$type<'hand' | 'random'>(),
		/** Filters of a random deal, so the Joker replacement draws under the same ones. */
		filters: text('filters', { mode: 'json' }).$type<MovieFilters>(),
		round: text('round', { mode: 'json' }).$type<Round>().notNull(),
		reminderSentAt: ts('reminder_sent_at'),
		createdAt: now('created_at'),
		updatedAt: now('updated_at').$onUpdate(() => new Date())
	},
	(t) => [index('night_starts_idx').on(t.startsAt)]
);

/** Members as a list, so groups of 3+ (v2) need no schema change. */
export const nightMember = sqliteTable(
	'night_member',
	{
		nightId: text('night_id')
			.notNull()
			.references(() => night.id, { onDelete: 'cascade' }),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
	},
	(t) => [
		primaryKey({ columns: [t.nightId, t.userId] }),
		index('night_member_user_idx').on(t.userId)
	]
);

export type NotificationType =
	| 'night_invite'
	| 'night_accepted'
	| 'night_declined'
	| 'night_cancelled'
	| 'picker_changed'
	| 'your_turn'
	| 'dealt'
	| 'joker'
	| 'replaced'
	| 'picked'
	| 'mark_watched'
	| 'friend_joined';

export const notification = sqliteTable(
	'notification',
	{
		id: id(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		type: text('type').$type<NotificationType>().notNull(),
		nightId: text('night_id').references(() => night.id, { onDelete: 'cascade' }),
		actorId: text('actor_id').references(() => user.id, { onDelete: 'set null' }),
		data: text('data', { mode: 'json' }).$type<Record<string, string>>(),
		createdAt: now('created_at'),
		readAt: ts('read_at')
	},
	(t) => [index('notification_user_idx').on(t.userId, t.createdAt)]
);

export const pushSubscription = sqliteTable('push_subscription', {
	endpoint: text('endpoint').primaryKey(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	p256dh: text('p256dh').notNull(),
	auth: text('auth').notNull(),
	createdAt: now('created_at')
});

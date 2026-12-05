import { and, desc, eq, isNull } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { describe } from '#lib/notifications.ts';
import { formatNight } from '#lib/time.ts';
import { db, schema } from '#lib/server/db/index.ts';
import { ping } from '#lib/server/bus.ts';

const { notification, night } = schema;
const actor = alias(schema.user, 'actor');
const STILL_NEW_MS = 5 * 60_000;

export const load = ({ locals }) => {
	const me = locals.user!.id;
	const rows = db
		.select({
			n: notification,
			actorName: actor.name,
			startsAt: night.startsAt,
			hasTime: night.hasTime,
			undated: night.undated
		})
		.from(notification)
		.leftJoin(actor, eq(actor.id, notification.actorId))
		.leftJoin(night, eq(night.id, notification.nightId))
		.where(eq(notification.userId, me))
		.orderBy(desc(notification.createdAt))
		.limit(100)
		.all();

	// Viewing the inbox reads everything; the ping refreshes the badge in the nav.
	const read = db
		.update(notification)
		.set({ readAt: new Date() })
		.where(and(eq(notification.userId, me), isNull(notification.readAt)))
		.run();
	if (read.changes) ping([me], 'inbox');

	const now = Date.now();
	return {
		items: rows.map(({ n, actorName, startsAt, hasTime, undated }) => ({
			id: n.id,
			createdAt: n.createdAt,
			// Marked read on this visit; stays highlighted for a few minutes so the reload after the ping keeps it.
			fresh: !n.readAt || now - n.readAt.getTime() < STILL_NEW_MS,
			...describe({
				type: n.type,
				actorName,
				nightLabel: startsAt && !undated ? formatNight(startsAt, !!hasTime) : null,
				nightId: n.nightId,
				data: n.data
			})
		}))
	};
};

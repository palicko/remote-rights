import { eq, inArray } from 'drizzle-orm';
import * as webpush from 'web-push';
import { VAPID_PUBLIC_KEY } from '$app/env/public';
import { VAPID_PRIVATE_KEY, VAPID_SUBJECT } from '$app/env/private';
import { describe } from '#lib/notifications.ts';
import { formatNight } from '#lib/time.ts';
import { db, schema } from './db/index.ts';
import type { NotificationType } from './db/schema.ts';
import { ping } from './bus.ts';

export const pushEnabled = !!(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (pushEnabled) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY!, VAPID_PRIVATE_KEY!);

/** Writes an inbox entry for each user, pings their open tabs and sends Web Push. */
export function notify(
	userIds: string[],
	n: { type: NotificationType; nightId?: string; actorId?: string; data?: Record<string, string> }
) {
	const ids = [...new Set(userIds)].filter((id) => id !== n.actorId);
	if (!ids.length) return;
	db.insert(schema.notification)
		.values(ids.map((userId) => ({ userId, ...n, data: n.data ?? null })))
		.run();
	ping(ids, 'notification');
	if (pushEnabled) void push(ids, n).catch((e) => console.error('[push]', e));
}

async function push(
	userIds: string[],
	n: { type: NotificationType; nightId?: string; actorId?: string; data?: Record<string, string> }
) {
	const actor = n.actorId
		? db
				.select({ name: schema.user.name })
				.from(schema.user)
				.where(eq(schema.user.id, n.actorId))
				.get()
		: undefined;
	const night = n.nightId
		? db.select().from(schema.night).where(eq(schema.night.id, n.nightId)).get()
		: undefined;
	const msg = describe({
		type: n.type,
		actorName: actor?.name ?? null,
		nightLabel: night && !night.undated ? formatNight(night.startsAt, night.hasTime) : null,
		nightId: n.nightId ?? null,
		data: n.data ?? null
	});
	const subs = db
		.select()
		.from(schema.pushSubscription)
		.where(inArray(schema.pushSubscription.userId, userIds))
		.all();
	await Promise.all(
		subs.map(async (s) => {
			try {
				await webpush.sendNotification(
					{ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
					JSON.stringify({ ...msg, tag: n.nightId ?? n.type }),
					{ TTL: 24 * 3600 }
				);
			} catch (e) {
				const code = (e as { statusCode?: number }).statusCode;
				// 404/410: the browser dropped the subscription, so forget it.
				if (code === 404 || code === 410) {
					db.delete(schema.pushSubscription)
						.where(eq(schema.pushSubscription.endpoint, s.endpoint))
						.run();
				} else throw e;
			}
		})
	);
}

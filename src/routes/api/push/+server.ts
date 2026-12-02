import { error, json } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.ts';

const { pushSubscription } = schema;

const str = (v: unknown, max: number) => typeof v === 'string' && v.length > 0 && v.length <= max;

/** Stores this device's push subscription for the signed-in user. */
export const POST = async ({ locals, request }) => {
	if (!locals.user) error(401);
	const body = await request.json().catch(() => null);
	const endpoint = body?.endpoint;
	const keys = body?.keys;
	if (
		!str(endpoint, 2048) ||
		!endpoint.startsWith('https://') ||
		!str(keys?.p256dh, 256) ||
		!str(keys?.auth, 64)
	) {
		error(400, 'Invalid push subscription.');
	}
	const row = { endpoint, userId: locals.user.id, p256dh: keys.p256dh, auth: keys.auth };
	// A device that switches accounts keeps its endpoint; it now belongs to the new user.
	db.insert(pushSubscription)
		.values(row)
		.onConflictDoUpdate({ target: pushSubscription.endpoint, set: row })
		.run();
	return json({ ok: true });
};

export const DELETE = async ({ locals, request }) => {
	if (!locals.user) error(401);
	const body = await request.json().catch(() => null);
	if (!str(body?.endpoint, 2048)) error(400, 'Missing endpoint.');
	db.delete(pushSubscription)
		.where(
			and(eq(pushSubscription.endpoint, body.endpoint), eq(pushSubscription.userId, locals.user.id))
		)
		.run();
	return json({ ok: true });
};

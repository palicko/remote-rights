import { and, count, eq, isNull } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.ts';

export const load = ({ locals, route }) => {
	const user = locals.user!;
	// The inbox page marks everything read while this load runs, so its count would be stale.
	const unread =
		route.id === '/(app)/inbox'
			? 0
			: (db
					.select({ n: count() })
					.from(schema.notification)
					.where(and(eq(schema.notification.userId, user.id), isNull(schema.notification.readAt)))
					.get()?.n ?? 0);
	return { me: { id: user.id, name: user.name, avatar: user.avatar as string }, unread };
};

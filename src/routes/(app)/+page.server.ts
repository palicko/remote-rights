import { endOfNightDay } from '#lib/time.ts';
import { friendsOf } from '#lib/server/friends.ts';
import { expireStale, membersOf, moviesById, nightsOf } from '#lib/server/nights.ts';
import { db, schema } from '#lib/server/db/index.ts';
import { inArray } from 'drizzle-orm';

export const load = ({ locals }) => {
	const me = locals.user!.id;
	expireStale();
	const now = new Date();
	const open = nightsOf(me)
		.filter((n) => n.status === 'invited' || n.status === 'accepted')
		.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

	const otherIds = new Map(open.map((n) => [n.id, membersOf(n.id).find((m) => m !== me) ?? null]));
	const ids = [...new Set([...otherIds.values()].filter((v): v is string => !!v))];
	const people = Object.fromEntries(
		(ids.length
			? db
					.select({ id: schema.user.id, name: schema.user.name, avatar: schema.user.avatar })
					.from(schema.user)
					.where(inArray(schema.user.id, ids))
					.all()
			: []
		).map((u) => [u.id, u])
	);
	const picks = moviesById(open.map((n) => n.round.pick));

	const nights = open.map((n) => {
		const pick = n.round.pick ? picks[Number(n.round.pick)] : null;
		return {
			id: n.id,
			startsAt: n.startsAt,
			hasTime: n.hasTime,
			status: n.status,
			phase: n.round.phase,
			iPick: n.pickerId === me,
			iCreated: n.createdBy === me,
			past: now >= endOfNightDay(n.startsAt),
			other: people[otherIds.get(n.id) ?? ''] ?? null,
			pick: pick ? { id: pick.id, title: pick.title, posterPath: pick.posterPath } : null
		};
	});
	return { nights, hasFriends: friendsOf(me).length > 0 };
};

import { fail, redirect } from '@sveltejs/kit';
import { friendsOf } from '#lib/server/friends.ts';
import { createNight, NightError, pairNights } from '#lib/server/nights.ts';
import { dateInZone } from '#lib/time.ts';

export const load = ({ locals, url }) => {
	const me = locals.user!.id;
	const friends = friendsOf(me);
	const history = Object.fromEntries(
		friends.map((f) => [
			f.id,
			pairNights(me, f.id).map((n) => ({
				startsAt: n.startsAt,
				pickerId: n.pickerId,
				status: n.status,
				createdAt: n.createdAt
			}))
		])
	);
	return {
		friends,
		history,
		today: dateInZone(new Date()),
		friend: url.searchParams.get('friend'),
		date: url.searchParams.get('date')
	};
};

export const actions = {
	default: async ({ locals, request }) => {
		const f = await request.formData();
		const input = {
			friendId: String(f.get('friend') ?? ''),
			date: String(f.get('date') ?? ''),
			time: String(f.get('time') ?? ''),
			pickerId: String(f.get('picker') ?? '')
		};
		let id: string;
		try {
			id = createNight(locals.user!.id, input);
		} catch (e) {
			if (e instanceof NightError) return fail(e.status, { message: e.message });
			throw e;
		}
		redirect(303, `/nights/${id}`);
	}
};

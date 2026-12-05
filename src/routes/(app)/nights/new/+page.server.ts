import { fail, redirect } from '@sveltejs/kit';
import { friendsOf } from '#lib/server/friends.ts';
import { createNight, NightError, pairNights } from '#lib/server/nights.ts';
import { watchlistOf } from '#lib/server/watchlist.ts';
import { dateInZone } from '#lib/time.ts';

/** Movies per genre on someone's watchlist, for the theme picker. */
function genreCounts(userId: string) {
	const counts: Record<string, number> = {};
	for (const m of watchlistOf(userId)) for (const g of m.genres) counts[g] = (counts[g] ?? 0) + 1;
	return counts;
}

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
		// Whoever picks deals from their own list, so the theme picker shows the picker's counts.
		genres: Object.fromEntries(
			[me, ...friends.map((f) => f.id)].map((id) => [id, genreCounts(id)])
		),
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
			// "Next movie night" sends no date.
			date: f.get('undated') ? undefined : String(f.get('date') ?? ''),
			time: String(f.get('time') ?? ''),
			pickerId: String(f.get('picker') ?? ''),
			genre: String(f.get('genre') ?? '')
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

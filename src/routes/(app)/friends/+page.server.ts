import { fail } from '@sveltejs/kit';
import {
	areFriends,
	createInvite,
	friendsOf,
	INVITE_DAYS,
	unlinkFriends
} from '#lib/server/friends.ts';
import { cancelOpenNights } from '#lib/server/nights.ts';
import { ping } from '#lib/server/bus.ts';

export const load = ({ locals }) => ({
	friends: friendsOf(locals.user!.id),
	inviteDays: INVITE_DAYS
});

export const actions = {
	invite: ({ locals, url }) => ({
		inviteUrl: `${url.origin}/invite/${createInvite(locals.user!.id)}`
	}),

	unlink: async ({ locals, request }) => {
		const me = locals.user!.id;
		const friendId = String((await request.formData()).get('friendId') ?? '');
		if (!areFriends(me, friendId)) return fail(404, { message: 'That friend is already gone.' });
		cancelOpenNights(me, friendId);
		unlinkFriends(me, friendId);
		ping([friendId], 'friends');
		return { unlinked: true };
	}
};

import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { auth } from '#lib/server/auth.ts';
import { db, schema } from '#lib/server/db/index.ts';
import { cancelOpenNights } from '#lib/server/nights.ts';
import { saveProfile } from '#lib/server/profile.ts';

export const actions = {
	profile: ({ locals, request }) => saveProfile(locals.user!.id, request),

	logout: async ({ request }) => {
		await auth.api.signOut({ headers: request.headers });
		redirect(303, '/login');
	},

	delete: async ({ locals, request }) => {
		const me = locals.user!.id;
		if (String((await request.formData()).get('confirm') ?? '') !== 'DELETE') {
			return fail(400, { deleteMessage: 'Type DELETE to confirm.' });
		}
		cancelOpenNights(me);
		await auth.api.signOut({ headers: request.headers }); // clears the cookie
		// Cascades: sessions, watchlist, history, friendships, invites, inbox, push subscriptions.
		db.delete(schema.user).where(eq(schema.user.id, me)).run();
		redirect(303, '/login');
	}
};

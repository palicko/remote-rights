import { fail, redirect } from '@sveltejs/kit';
import { claimInvite, findInvite, reserveInviteSignup } from '#lib/server/friends.ts';
import { accountExists, isEmail, normalizeEmail, requestMagicLink } from '#lib/server/login.ts';
import { notify } from '#lib/server/notify.ts';

const NEW_ACCOUNT_MS = 10 * 60_000;

export const load = ({ params, locals }) => {
	const found = findInvite(params.token);
	return {
		inviter: found?.inviter ?? null,
		own: !!found && found.inviter.id === locals.user?.id,
		signedIn: !!locals.user
	};
};

export const actions = {
	/** Logged out: sign up (or sign in) by email, then come back here to link up. */
	email: async ({ params, request, getClientAddress }) => {
		const found = findInvite(params.token);
		if (!found) return fail(410, { message: 'This invite is no longer valid.' });
		const form = await request.formData();
		const email = normalizeEmail(String(form.get('email') ?? ''));
		const name = String(form.get('name') ?? '')
			.trim()
			.slice(0, 40);
		if (!name) return fail(400, { email, name, message: 'Tell your friend who you are.' });
		if (!isEmail(email))
			return fail(400, { email, name, message: 'That email doesn’t look right.' });
		if (!accountExists(email) && !reserveInviteSignup(found.invite.id, email)) {
			return fail(409, {
				email,
				name,
				message: 'Someone else already signed up with this invite. Ask your friend for a new link.'
			});
		}
		const back = `/invite/${params.token}`;
		const result = await requestMagicLink({
			email,
			name,
			ip: getClientAddress(),
			headers: request.headers,
			callbackURL: back,
			newUserCallbackURL: back
		});
		if (result === 'invalid')
			return fail(400, { email, name, message: 'That email doesn’t look right.' });
		if (result === 'rate_limited') {
			return fail(429, {
				email,
				name,
				message: 'Too many sign-in links. Try again in 15 minutes.'
			});
		}
		return { sent: email.trim().toLowerCase() };
	},

	/** Logged in: use the invite and become friends. */
	claim: ({ params, locals }) => {
		if (!locals.user) redirect(303, `/invite/${params.token}`);
		const inviter = claimInvite(params.token, locals.user.id);
		if (!inviter) return fail(410, { message: 'This invite is no longer valid.' });
		notify([inviter.id], { type: 'friend_joined', actorId: locals.user.id });
		const fresh = Date.now() - new Date(locals.user.createdAt).getTime() < NEW_ACCOUNT_MS;
		redirect(303, fresh ? '/welcome' : '/friends');
	}
};

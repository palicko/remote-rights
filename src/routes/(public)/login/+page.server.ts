import { fail, redirect } from '@sveltejs/kit';
import { safeNext } from '#lib/redirect.ts';
import { requestMagicLink } from '#lib/server/login.ts';

export const load = ({ locals, url }) => {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
	return { linkError: url.searchParams.get('error') === 'link' };
};

export const actions = {
	default: async ({ request, url, getClientAddress }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '');
		const result = await requestMagicLink({
			email,
			ip: getClientAddress(),
			headers: request.headers,
			callbackURL: safeNext(url.searchParams.get('next'))
		});
		if (result === 'invalid')
			return fail(400, { email, message: 'That email doesn’t look right.' });
		if (result === 'rate_limited') {
			return fail(429, { email, message: 'Too many sign-in links. Try again in 15 minutes.' });
		}
		return { sent: email.trim().toLowerCase() };
	}
};

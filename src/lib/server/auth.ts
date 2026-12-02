import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { magicLink } from 'better-auth/plugins/magic-link';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { BETTER_AUTH_SECRET, ORIGIN } from '$app/env/private';
import { db, schema } from './db/index.ts';
import { magicLinkMail, sendMail } from './mail.ts';

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'sqlite', schema }),
	user: {
		additionalFields: {
			avatar: { type: 'string', required: false, defaultValue: 'goggles', input: false }
		}
	},
	session: { expiresIn: 60 * 60 * 24 * 60, updateAge: 60 * 60 * 24 },
	plugins: [
		magicLink({
			expiresIn: 15 * 60,
			storeToken: 'hashed',
			async sendMagicLink({ email, url }) {
				// Link to a confirm page, not the verify URL: mail scanners prefetch links and would
				// burn the single-use token before the person taps it.
				const verify = new URL(url);
				const confirm = new URL('/login/confirm', ORIGIN);
				confirm.searchParams.set('next', verify.pathname + verify.search);
				// Not awaited: a slow SMTP send would reveal that the email has an account.
				void sendMail(magicLinkMail(email, confirm.toString())).catch((e) =>
					console.error('[mail] magic link', e)
				);
			}
		}),
		sveltekitCookies(getRequestEvent) // must stay last
	]
});

export type AuthUser = typeof auth.$Infer.Session.user;
export type AuthSession = typeof auth.$Infer.Session.session;

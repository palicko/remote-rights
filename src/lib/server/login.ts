import { eq } from 'drizzle-orm';
import { dev } from '$app/env';
import { OWNER_EMAIL } from '$app/env/private';
import { auth } from './auth.ts';
import { db, schema } from './db/index.ts';
import { allow } from './ratelimit.ts';

const WINDOW = 15 * 60_000;

export type LinkResult = 'sent' | 'rate_limited' | 'invalid';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const isEmail = (email: string) =>
	/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
export const accountExists = (email: string) =>
	!!db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email)).get();

/**
 * The only way to get a magic link. The public Better Auth endpoint is blocked in hooks.server.ts,
 * so sign-up happens only here: for an invite, or for OWNER_EMAIL (bootstrapping the first user).
 * Unknown emails get the same 'sent' answer, so the form doesn't reveal who has an account.
 */
export async function requestMagicLink(opts: {
	email: string;
	ip: string;
	headers: Headers;
	/** Set when signing up through a valid invite. */
	name?: string;
	callbackURL?: string;
	/** Where a brand-new account lands. Invites send it back to the invite page to link up. */
	newUserCallbackURL?: string;
}): Promise<LinkResult> {
	const email = normalizeEmail(opts.email);
	if (!isEmail(email)) return 'invalid';
	// Dev skips limits: every local test signs in from the same IP.
	if (!dev && (!allow(`ip:${opts.ip}`, 10, WINDOW) || !allow(`email:${email}`, 3, WINDOW))) {
		return 'rate_limited';
	}

	const exists = accountExists(email);
	const maySignUp = opts.name !== undefined || email === OWNER_EMAIL;
	if (!exists && !maySignUp) return 'sent';

	await auth.api.signInMagicLink({
		body: {
			email,
			name: exists ? undefined : opts.name?.trim() || email.split('@')[0],
			callbackURL: opts.callbackURL ?? '/',
			newUserCallbackURL: opts.newUserCallbackURL ?? '/welcome',
			errorCallbackURL: '/login?error=link'
		},
		headers: opts.headers
	});
	return 'sent';
}

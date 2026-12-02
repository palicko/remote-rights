import { redirect } from '@sveltejs/kit';

/** The emailed link lands here; the token is only spent when the person taps the button. */
export const load = ({ url }) => {
	const next = url.searchParams.get('next') ?? '';
	if (!next.startsWith('/api/auth/magic-link/verify?')) redirect(303, '/login?error=link');
	return { next };
};

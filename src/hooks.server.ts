import { redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { runMigrations } from '#lib/server/db/index.ts';
import { startScheduler } from '#lib/server/scheduler.ts';

export const init: ServerInit = () => {
	if (building) return;
	runMigrations();
	startScheduler();
};

export const handle: Handle = async ({ event, resolve }) => {
	// Sign-up is invite-only, so magic links are only requested server-side (#lib/server/login.ts).
	if (event.url.pathname === '/api/auth/sign-in/magic-link') {
		return new Response('Not found', { status: 404 });
	}

	const found = building ? null : await auth.api.getSession({ headers: event.request.headers });
	event.locals.user = found?.user ?? null;
	event.locals.session = found?.session ?? null;

	if (!event.locals.user && event.route.id?.startsWith('/(app)')) {
		const next = event.url.pathname + event.url.search;
		redirect(303, next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`);
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

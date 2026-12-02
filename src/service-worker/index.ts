import { self } from '$app/service-worker';
import { assets, immutable } from '$app/manifest';
import { version } from '$app/env';

const CACHE = `rr-${version}`;
// Build output plus static files (art, icons, fonts): the app shell works offline.
const PRECACHE = [...immutable, ...assets].map((f) => f.path);

const OFFLINE = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · Remote Rights</title><body style="margin:0;min-height:100dvh;display:grid;place-items:center;background:#06080e;color:#efe4cf;font-family:system-ui,sans-serif;text-align:center">
<div><h1 style="color:#e0b866">You're offline</h1><p>Movie night needs a connection. Try again in a moment.</p></div>`;

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (event) => {
	const req = event.request;
	const url = new URL(req.url);
	if (
		req.method !== 'GET' ||
		url.origin !== self.location.origin ||
		url.pathname.startsWith('/api/')
	)
		return;

	if (PRECACHE.includes(url.pathname)) {
		event.respondWith(caches.match(req).then((hit) => hit ?? fetch(req)));
	} else if (req.mode === 'navigate') {
		// Network first: pages carry live data, so a cached copy would mislead.
		event.respondWith(
			fetch(req).catch(
				() =>
					new Response(OFFLINE, {
						status: 503,
						headers: { 'Content-Type': 'text/html; charset=utf-8' }
					})
			)
		);
	}
});

self.addEventListener('push', (event) => {
	const msg = (event.data?.json() ?? {}) as {
		title?: string;
		body?: string;
		url?: string;
		tag?: string;
	};
	event.waitUntil(
		self.registration.showNotification(msg.title ?? 'Remote Rights', {
			body: msg.body,
			tag: msg.tag,
			icon: '/icons/icon-192.png',
			data: { url: msg.url ?? '/' }
		})
	);
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const url = new URL(
		(event.notification.data as { url?: string })?.url ?? '/',
		self.location.origin
	).href;
	event.waitUntil(
		(async () => {
			const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
			const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
			if (open) {
				await open.focus();
				await open.navigate(url);
			} else await self.clients.openWindow(url);
		})()
	);
});

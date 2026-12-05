// Client-side Web Push helpers. The service worker shows the notifications.

import { VAPID_PUBLIC_KEY } from '$app/env/public';

export const pushConfigured = !!VAPID_PUBLIC_KEY;

export type PushState = 'unconfigured' | 'unsupported' | 'ios-install' | 'denied' | 'on' | 'off';

export const isIos = () =>
	/iPad|iPhone|iPod/.test(navigator.userAgent) ||
	(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isStandalone = () =>
	matchMedia('(display-mode: standalone)').matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true;

const supported = () =>
	'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export async function pushState(): Promise<PushState> {
	if (!pushConfigured) return 'unconfigured';
	// iOS only exposes Web Push to apps added to the home screen.
	if (isIos() && !isStandalone()) return 'ios-install';
	if (!supported()) return 'unsupported';
	if (Notification.permission === 'denied') return 'denied';
	const reg = await navigator.serviceWorker.ready;
	return (await reg.pushManager.getSubscription()) ? 'on' : 'off';
}

function keyBytes(base64url: string) {
	const raw = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
	return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function subscribe(): Promise<PushState> {
	if (!pushConfigured || !supported()) return pushState();
	if ((await Notification.requestPermission()) !== 'granted') return pushState();
	const reg = await navigator.serviceWorker.ready;
	const sub =
		(await reg.pushManager.getSubscription()) ??
		(await reg.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: keyBytes(VAPID_PUBLIC_KEY!)
		}));
	await save(sub);
	return 'on';
}

async function save(sub: PushSubscription) {
	const res = await fetch('/api/push', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(sub.toJSON())
	});
	if (!res.ok) throw new Error('Could not save the subscription.');
}

/**
 * Re-sends this device's subscription (the server upserts it). Heals a save that failed after the
 * browser subscribed, and moves the device to whoever is signed in now.
 */
export async function resync() {
	const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
	if (sub) await save(sub);
}

export async function unsubscribe(): Promise<PushState> {
	if (!supported()) return pushState();
	const reg = await navigator.serviceWorker.ready;
	const sub = await reg.pushManager.getSubscription();
	if (sub) {
		await fetch('/api/push', {
			method: 'DELETE',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ endpoint: sub.endpoint })
		});
		await sub.unsubscribe();
	}
	return 'off';
}

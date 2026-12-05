<script lang="ts">
	import { onMount } from 'svelte';
	import { pushState, resync, subscribe, type PushState } from '#lib/push.ts';

	// Per device, like the subscription itself. "Not now" hides it for a few days, not forever:
	// without push nobody hears that it's their turn.
	const KEY = 'push-nudge-snoozed-until';
	const SNOOZE_MS = 3 * 86_400_000;

	let status = $state<PushState | null>(null);
	let busy = $state(false);
	let error = $state('');

	const snoozed = () => {
		try {
			return Number(localStorage.getItem(KEY)) > Date.now();
		} catch {
			return false;
		}
	};

	const check = async () => {
		const s = await pushState();
		if (s === 'on') resync().catch(() => {});
		status = snoozed() ? null : s;
	};

	onMount(() => {
		check();
		// Permission may have changed in browser settings while the app was in the background.
		const onVisible = () => document.visibilityState === 'visible' && check();
		document.addEventListener('visibilitychange', onVisible);
		return () => document.removeEventListener('visibilitychange', onVisible);
	});

	function snooze() {
		try {
			localStorage.setItem(KEY, String(Date.now() + SNOOZE_MS));
		} catch {
			// Private mode: it just shows again next visit.
		}
		status = null;
	}

	async function turnOn() {
		busy = true;
		error = '';
		try {
			status = await subscribe();
			if (status === 'denied')
				error = 'Notifications are blocked. Allow them in your browser settings.';
		} catch {
			error = 'That didn’t work. Try again.';
		}
		busy = false;
	}
</script>

{#if status === 'off' || status === 'ios-install' || status === 'denied'}
	<div
		class="mx-4 mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-ember-500/10 px-4 py-3 text-sm ring-1 ring-ember-400/40 sm:mx-8"
		role="status"
	>
		<p class="min-w-0 flex-1">
			{#if status === 'off'}
				<strong>Turn on notifications</strong> so you know when it’s your turn or a movie gets picked.
			{:else if status === 'ios-install'}
				<strong>Get notified on your iPhone:</strong> tap Share → Add to Home Screen, then open Remote
				Rights from there.
			{:else}
				<strong>Notifications are blocked.</strong> Allow them for this site in your browser settings,
				or you’ll miss your turn.
			{/if}
			{#if error}<span class="mt-1 block text-ember-300">{error}</span>{/if}
		</p>
		<div class="flex shrink-0 gap-2">
			{#if status === 'off'}
				<button class="btn px-3 py-1.5 text-sm" disabled={busy} onclick={turnOn}>Turn on</button>
			{:else}
				<a href="/settings" class="btn-ghost px-3 py-1.5 text-sm">How</a>
			{/if}
			<button class="btn-ghost px-3 py-1.5 text-sm" onclick={snooze}>Not now</button>
		</div>
	</div>
{/if}

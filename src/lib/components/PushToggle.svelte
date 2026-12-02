<script lang="ts">
	import { onMount } from 'svelte';
	import { pushState, subscribe, unsubscribe, type PushState } from '#lib/push.ts';

	let status = $state<PushState | null>(null);
	let busy = $state(false);
	let error = $state('');

	onMount(async () => {
		status = await pushState();
	});

	async function run(fn: () => Promise<PushState>) {
		busy = true;
		error = '';
		try {
			status = await fn();
		} catch {
			error = 'That didn’t work. Try again.';
		}
		busy = false;
	}
</script>

{#if status === null}
	<p class="text-sm text-paper-dim">Checking notifications…</p>
{:else if status === 'unconfigured'}
	<p class="text-sm text-paper-dim">
		Push notifications aren’t set up on this server. New events show in your inbox.
	</p>
{:else if status === 'ios-install'}
	<div class="text-sm text-paper-dim">
		<p>On iPhone and iPad, notifications only work from the home screen app:</p>
		<ol class="mt-2 list-decimal space-y-1 pl-5">
			<li>Tap <strong class="text-paper">Share</strong> in Safari’s toolbar.</li>
			<li>Choose <strong class="text-paper">Add to Home Screen</strong>.</li>
			<li>Open Remote Rights from the home screen and turn notifications on there.</li>
		</ol>
	</div>
{:else if status === 'unsupported'}
	<p class="text-sm text-paper-dim">
		This browser can’t receive push notifications. New events show in your inbox.
	</p>
{:else if status === 'denied'}
	<p class="text-sm text-paper-dim">
		Notifications are blocked for this site. Allow them in your browser settings, then come back.
	</p>
{:else}
	<div class="flex items-center justify-between gap-3">
		<p class="text-sm">
			{status === 'on'
				? 'Notifications are on for this device.'
				: 'Get a ping when it’s your turn or a movie gets picked.'}
		</p>
		{#if status === 'on'}
			<button class="btn-ghost shrink-0" disabled={busy} onclick={() => run(unsubscribe)}>
				Turn off
			</button>
		{:else}
			<button class="btn-hex shrink-0" disabled={busy} onclick={() => run(subscribe)}>
				Turn on
			</button>
		{/if}
	</div>
{/if}
{#if error}<p class="mt-2 text-sm text-ember-300" role="alert">{error}</p>{/if}

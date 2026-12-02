<script lang="ts">
	import { enhance } from '$app/forms';
	import AvatarPicker from '#lib/components/AvatarPicker.svelte';
	import PushToggle from '#lib/components/PushToggle.svelte';
	import { unsubscribe } from '#lib/push.ts';

	let { data, form } = $props();
	let name = $derived(data.me.name);
	let avatar = $derived(data.me.avatar);
	let confirmText = $state('');
</script>

<svelte:head><title>Settings · Remote Rights</title></svelte:head>

<div class="mx-auto max-w-2xl space-y-5 px-4 py-6 sm:px-8">
	<h1 class="heading text-2xl">Settings</h1>

	<form
		method="POST"
		action="?/profile"
		use:enhance={() =>
			async ({ update }) =>
				update({ reset: false })}
		class="space-y-5 panel p-5"
	>
		<h2 class="font-semibold text-brass-200">Profile</h2>
		<div>
			<label class="label" for="name">Display name</label>
			<input id="name" name="name" required maxlength="40" class="input" bind:value={name} />
		</div>
		<AvatarPicker bind:value={avatar} />
		{#if form?.message}<p class="text-sm text-ember-300" role="alert">{form.message}</p>{/if}
		{#if form && 'saved' in form}<p class="text-sm text-hex-300" role="status">Saved.</p>{/if}
		<button class="btn">Save profile</button>
	</form>

	<section class="panel p-5">
		<h2 class="mb-3 font-semibold text-brass-200">Notifications</h2>
		<PushToggle />
	</section>

	<section class="flex flex-wrap items-center gap-3 panel p-5">
		<a href="/history" class="btn-ghost">Watched history</a>
		<form
			method="POST"
			action="?/logout"
			use:enhance={async () => {
				// Shared device: stop this browser getting our notifications after logout.
				// Capped: serviceWorker.ready never resolves without a registered worker.
				await Promise.race([unsubscribe(), new Promise((r) => setTimeout(r, 1500))]).catch(
					() => {}
				);
				return async ({ update }) => update();
			}}
		>
			<button class="btn-ghost">Log out</button>
		</form>
	</section>

	<form method="POST" action="?/delete" class="panel p-5 ring-1 ring-ember-600/50">
		<h2 class="font-semibold text-ember-300">Delete account</h2>
		<p class="mt-1 text-sm text-paper-dim">
			Removes your profile, watchlist, history and friends for good, and cancels your upcoming movie
			nights. This can’t be undone.
		</p>
		<label class="mt-4 label" for="confirm">Type DELETE to confirm</label>
		<input id="confirm" name="confirm" autocomplete="off" class="input" bind:value={confirmText} />
		{#if form && 'deleteMessage' in form}<p class="mt-2 text-sm text-ember-300" role="alert">
				{form.deleteMessage}
			</p>{/if}
		<button class="mt-4 btn" disabled={confirmText !== 'DELETE'}>Delete my account</button>
	</form>
</div>

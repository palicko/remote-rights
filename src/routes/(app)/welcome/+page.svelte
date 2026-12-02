<script lang="ts">
	import { enhance } from '$app/forms';
	import AvatarPicker from '#lib/components/AvatarPicker.svelte';
	import PushToggle from '#lib/components/PushToggle.svelte';

	let { data, form } = $props();
	let name = $derived(data.me.name);
	let avatar = $derived(data.me.avatar);
	let step = $state<'profile' | 'notifications'>('profile');
	let busy = $state(false);
</script>

<svelte:head><title>Welcome · Remote Rights</title></svelte:head>

<div class="mx-auto max-w-lg px-4 py-8">
	<p class="text-sm text-hex-300">Step {step === 'profile' ? 1 : 2} of 2</p>
	{#if step === 'profile'}
		<h1 class="mt-1 heading text-2xl">Welcome to Remote Rights</h1>
		<p class="mt-2 text-sm text-paper-dim">This is how your friends will see you.</p>
		<form
			method="POST"
			class="mt-6 space-y-5 panel p-5"
			use:enhance={() => {
				busy = true;
				return async ({ result, update }) => {
					await update({ reset: false });
					busy = false;
					if (result.type === 'success') step = 'notifications';
				};
			}}
		>
			<div>
				<label class="label" for="name">Display name</label>
				<input id="name" name="name" required maxlength="40" class="input" bind:value={name} />
			</div>
			<AvatarPicker bind:value={avatar} />
			{#if form?.message}<p class="text-sm text-ember-300" role="alert">{form.message}</p>{/if}
			<button class="btn w-full" disabled={busy}>Continue</button>
		</form>
	{:else}
		<h1 class="mt-1 heading text-2xl">Stay in the loop</h1>
		<p class="mt-2 text-sm text-paper-dim">
			Remote Rights pings you when it’s your turn to deal, when a movie is picked, and the morning
			after to mark the night as watched. There are no emails apart from sign-in links.
		</p>
		<div class="mt-6 panel p-5">
			<PushToggle />
		</div>
		<a href="/" class="mt-6 btn w-full">Let’s go</a>
	{/if}
</div>

<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
	let busy = $state(false);
</script>

<svelte:head><title>Sign in · Remote Rights</title></svelte:head>

<div class="grain relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
	<img
		src="/art/hero-backdrop.webp"
		alt=""
		class="painterly absolute inset-0 h-full w-full object-cover opacity-50"
	/>
	<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/30"></div>

	<div class="relative w-full max-w-sm">
		<img
			src="/art/remote.webp"
			alt=""
			class="float -mb-2 -ml-4 w-32 -rotate-12 drop-shadow-[0_0_30px_rgb(52_211_195/.45)]"
		/>
		<h1 class="font-display text-4xl font-black tracking-wide text-brass-300">Remote Rights</h1>
		<p class="mt-2 text-paper-dim">
			Movie night with friends, without the fight over who holds the remote.
		</p>

		<div class="mt-8 panel p-5">
			{#if form && 'sent' in form}
				<h2 class="heading text-lg">Check your email</h2>
				<p class="mt-2 text-sm text-paper-dim">
					If <strong class="text-paper">{form.sent}</strong> has an account, a sign-in link is on its
					way. It works once and expires in 15 minutes.
				</p>
				<p class="mt-3 text-xs text-paper-dim">New here? Ask a friend for an invite link.</p>
			{:else}
				<form
					method="POST"
					use:enhance={() => {
						busy = true;
						return async ({ update }) => {
							await update();
							busy = false;
						};
					}}
				>
					<label class="label" for="email">Email</label>
					<input
						id="email"
						name="email"
						type="email"
						required
						autocomplete="email"
						class="input"
						value={form?.email ?? ''}
					/>
					{#if form?.message}<p class="mt-2 text-sm text-ember-300" role="alert">
							{form.message}
						</p>{/if}
					{#if data.linkError}
						<p class="mt-2 text-sm text-ember-300" role="alert">
							That link expired or was already used. Get a new one.
						</p>
					{/if}
					<button class="mt-4 btn w-full" disabled={busy}>
						{busy ? 'Sending…' : 'Email me a sign-in link'}
					</button>
				</form>
			{/if}
		</div>
	</div>
</div>

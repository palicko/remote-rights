<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';

	let { data, form } = $props();
	let busy = $state(false);

	const submit = () => {
		busy = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = false;
		};
	};
</script>

<svelte:head><title>Invite · Remote Rights</title></svelte:head>

<div class="grain relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
	<img
		src="/art/lounge-backdrop.webp"
		alt=""
		class="painterly absolute inset-0 h-full w-full object-cover opacity-40"
	/>
	<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/75 to-ink-950/40"></div>

	<div class="relative w-full max-w-sm">
		<p class="flex items-center gap-2 font-display text-xl font-black tracking-wide text-brass-300">
			<img
				src="/art/remote.webp"
				alt=""
				class="float -my-4 -ml-3 w-20 -rotate-12 drop-shadow-[0_0_24px_rgb(52_211_195/.45)]"
			/>
			Remote Rights
		</p>

		<div class="mt-6 panel p-6">
			{#if !data.inviter}
				<h1 class="heading text-xl">This invite is gone</h1>
				<p class="mt-2 text-sm text-paper-dim">
					Invite links work once and expire after 7 days. Ask your friend for a new one.
				</p>
				<a href={data.signedIn ? '/' : '/login'} class="mt-5 btn-ghost w-full">
					{data.signedIn ? 'Go home' : 'Sign in'}
				</a>
			{:else if data.own}
				<h1 class="heading text-xl">This is your invite</h1>
				<p class="mt-2 text-sm text-paper-dim">
					Send this link to a friend. It works once and expires after 7 days.
				</p>
				<a href="/friends" class="mt-5 btn-ghost w-full">Back to friends</a>
			{:else}
				<div class="flex items-center gap-3">
					<Avatar avatar={data.inviter.avatar} name={data.inviter.name} size="size-14" />
					<div>
						<p class="text-sm text-paper-dim">Movie night invite from</p>
						<h1 class="heading text-xl">{data.inviter.name}</h1>
					</div>
				</div>
				<p class="mt-4 text-sm text-paper-dim">
					Plan movie nights together and take turns holding the remote: one of you deals three
					movies, the other picks one or plays the Veto.
				</p>

				{#if form && 'sent' in form}
					<div class="mt-5 rounded-lg bg-ink-900/80 p-4 ring-1 ring-hex-400/40">
						<h2 class="font-semibold text-hex-200">Check your email</h2>
						<p class="mt-1 text-sm text-paper-dim">
							We sent a sign-in link to <strong class="text-paper">{form.sent}</strong>. Open it on
							this device to link up with {data.inviter.name}.
						</p>
					</div>
				{:else if data.signedIn}
					<form method="POST" action="?/claim" use:enhance={submit} class="mt-5">
						{#if form?.message}<p class="mb-3 text-sm text-ember-300" role="alert">
								{form.message}
							</p>{/if}
						<button class="btn w-full" disabled={busy}>Link up with {data.inviter.name}</button>
					</form>
				{:else}
					<form method="POST" action="?/email" use:enhance={submit} class="mt-5 space-y-3">
						<div>
							<label class="label" for="name">Your name</label>
							<input
								id="name"
								name="name"
								required
								maxlength="40"
								autocomplete="given-name"
								class="input"
								value={form && 'name' in form ? form.name : ''}
							/>
						</div>
						<div>
							<label class="label" for="email">Email</label>
							<input
								id="email"
								name="email"
								type="email"
								required
								autocomplete="email"
								class="input"
								value={form && 'email' in form ? form.email : ''}
							/>
						</div>
						{#if form?.message}<p class="text-sm text-ember-300" role="alert">
								{form.message}
							</p>{/if}
						<button class="btn w-full" disabled={busy}>
							{busy ? 'Sending…' : 'Email me a sign-in link'}
						</button>
						<p class="text-xs text-paper-dim">
							Already have an account? Use its email; we’ll sign you in and link you up.
						</p>
					</form>
				{/if}
			{/if}
		</div>
	</div>
</div>

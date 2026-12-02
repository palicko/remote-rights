<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import { lastNight, suggestPicker } from '#lib/game/picker.ts';
	import { zonedToUtc } from '#lib/time.ts';

	let { data, form } = $props();

	// Form fields start from the URL once, then belong to the person.
	let friendId = $state(untrack(() => data.friend ?? data.friends[0]?.id ?? ''));
	let date = $state(untrack(() => (data.date && data.date >= data.today ? data.date : data.today)));
	let time = $state('');
	/** Null follows the suggestion; set once the person picks someone themselves. */
	let chosen = $state<string | null>(null);
	let busy = $state(false);

	const friend = $derived(data.friends.find((f) => f.id === friendId));
	const people = $derived(friend ? [data.me, friend] : [data.me]);
	const nameOf = (id: string | null | undefined) =>
		people.find((p) => p.id === id)?.name ?? 'Someone';
	const startsAt = $derived(date ? zonedToUtc(date, time || '00:00') : new Date());
	const history = $derived(data.history[friendId] ?? []);
	const members = $derived<[string, string]>([data.me.id, friendId]);
	const suggested = $derived(
		friend ? suggestPicker(members, data.me.id, history, startsAt) : data.me.id
	);
	const last = $derived(friend ? lastNight(members, history, startsAt) : undefined);
	const picker = $derived(chosen ?? suggested);
	const reason = $derived(
		last
			? `Last time ${nameOf(last.pickerId)} picked, so it’s ${nameOf(suggested)}’s turn.`
			: 'No nights together yet, so you start.'
	);
</script>

<svelte:head><title>Plan a movie night · Remote Rights</title></svelte:head>

<div class="mx-auto max-w-lg px-4 py-6">
	<h1 class="heading text-2xl">Plan a movie night</h1>

	{#if !data.friends.length}
		<p class="mt-4 text-paper-dim">
			You need a friend first. <a href="/friends" class="text-hex-300 underline">Invite one</a>.
		</p>
	{:else}
		<form
			method="POST"
			class="mt-5 space-y-5 panel p-5"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update();
					busy = false;
				};
			}}
		>
			<fieldset>
				<legend class="label">With</legend>
				<div class="flex flex-wrap gap-2">
					{#each data.friends as f (f.id)}
						<label
							class={[
								'flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-1 ring-1 transition has-focus-visible:ring-2 has-focus-visible:ring-hex-400',
								friendId === f.id ? 'bg-ember-500/20 ring-ember-400' : 'ring-ink-600'
							]}
						>
							<input
								type="radio"
								name="friend"
								value={f.id}
								bind:group={friendId}
								class="sr-only"
								onchange={() => (chosen = null)}
							/>
							<Avatar avatar={f.avatar} name={f.name} size="size-8" />
							{f.name}
						</label>
					{/each}
				</div>
			</fieldset>

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label class="label" for="date">Date</label>
					<input
						id="date"
						name="date"
						type="date"
						required
						min={data.today}
						bind:value={date}
						class="input"
					/>
				</div>
				<div>
					<label class="label" for="time">
						Time <span class="text-paper-dim normal-case">(optional)</span>
					</label>
					<input id="time" name="time" type="time" bind:value={time} class="input" />
				</div>
			</div>

			<fieldset>
				<legend class="label">Who picks?</legend>
				<p class="mb-2 text-sm text-hex-300">{reason}</p>
				<div class="grid grid-cols-2 gap-2">
					{#each people as p (p.id)}
						<label
							class={[
								'flex cursor-pointer items-center gap-2 rounded-lg p-2 ring-1 transition has-focus-visible:ring-2 has-focus-visible:ring-hex-400',
								picker === p.id ? 'bg-ember-500/20 ring-ember-400' : 'ring-ink-600'
							]}
						>
							<input
								type="radio"
								name="picker"
								value={p.id}
								checked={picker === p.id}
								onchange={() => (chosen = p.id)}
								class="sr-only"
							/>
							<Avatar avatar={p.avatar} name={p.name} size="size-8" />
							<span>{p.id === data.me.id ? 'Me' : p.name}</span>
							{#if p.id === suggested}<span class="ml-auto text-[10px] text-brass-200 uppercase">
									Turn
								</span>{/if}
						</label>
					{/each}
				</div>
				{#if picker !== suggested}
					<p
						class="mt-2 rounded-md bg-neon-500/10 px-3 py-2 text-sm text-neon-300 ring-1 ring-neon-400/40"
						role="status"
					>
						It’s {nameOf(suggested)}’s turn. {friend?.name} will see that you changed it.
					</p>
				{/if}
			</fieldset>

			{#if form?.message}<p class="text-sm text-ember-300" role="alert">{form.message}</p>{/if}
			<button class="btn w-full py-3" disabled={busy}>
				{busy ? 'Sending…' : `Invite ${friend?.name ?? ''}`}
			</button>
		</form>
	{/if}
</div>

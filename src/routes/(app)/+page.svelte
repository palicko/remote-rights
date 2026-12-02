<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import { nightLine } from '#lib/game/status.ts';
	import { formatNight } from '#lib/time.ts';
	import { tmdbImage } from '#lib/tmdb-images.ts';

	let { data } = $props();

	type N = (typeof data.nights)[number];
	const invites = $derived(data.nights.filter((n) => n.status === 'invited' && !n.iCreated));
	const toMark = $derived(data.nights.filter((n) => n.status === 'accepted' && n.past));
	const upcoming = $derived(data.nights.filter((n) => !invites.includes(n) && !toMark.includes(n)));
	const yourMove = (n: N) =>
		(n.status === 'invited' && !n.iCreated) ||
		(n.status === 'accepted' &&
			((n.iPick && (n.phase === 'dealing' || n.phase === 'replacing')) ||
				(!n.iPick && n.phase === 'choosing')));
</script>

<svelte:head><title>Remote Rights</title></svelte:head>

<section class="relative overflow-hidden">
	<img
		src="/art/lounge-backdrop.webp"
		alt=""
		class="absolute inset-0 h-full w-full object-cover opacity-60"
	/>
	<div class="paint-texture absolute inset-0 opacity-40 mix-blend-overlay"></div>
	<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-ink-950/20"></div>
	<div class="relative px-4 pt-16 pb-8 sm:px-8 sm:pt-24">
		<p class="font-hand text-hex-300">Hi {data.me.name}</p>
		<h1 class="mt-1 font-display text-3xl leading-tight font-black text-paper sm:text-5xl">
			Who holds the remote tonight?
		</h1>
		{#if data.hasFriends}
			<a href="/nights/new" class="mt-5 btn px-5 py-3 text-base">Plan a movie night</a>
		{:else}
			<p class="mt-3 max-w-md text-paper-dim">Movie nights are for two. Invite a friend first.</p>
			<a href="/friends" class="mt-4 btn px-5 py-3 text-base">Invite a friend</a>
		{/if}
	</div>
</section>

{#snippet card(n: N)}
	<li>
		<a
			href="/nights/{n.id}"
			class={[
				'flex items-center gap-3 panel p-3 transition hover:-translate-y-0.5',
				yourMove(n) && 'ring-2 ring-ember-400/70'
			]}
		>
			{#if n.pick}
				<img
					src={tmdbImage(n.pick.posterPath, 'w92')}
					alt=""
					class="painterly h-16 w-11 rounded object-cover ring-1 ring-brass-400/60"
				/>
			{:else}
				<Avatar avatar={n.other?.avatar} name={n.other?.name} size="size-11" />
			{/if}
			<div class="min-w-0 flex-1">
				<p class="text-xs font-semibold tracking-wide text-brass-200 uppercase">
					{formatNight(n.startsAt, n.hasTime)} · with {n.other?.name ?? 'a former friend'}
				</p>
				<p class={['truncate', yourMove(n) ? 'font-semibold text-paper' : 'text-paper-dim']}>
					{toMark.includes(n)
						? n.pick
							? `Did you watch ${n.pick.title}?`
							: 'Nothing was picked. Cancel it?'
						: nightLine({
								status: n.status,
								phase: n.phase,
								iPick: n.iPick,
								iCreated: n.iCreated,
								otherName: n.other?.name ?? 'Your friend',
								pickTitle: n.pick?.title
							})}
				</p>
			</div>
			<span aria-hidden="true" class="text-brass-300">›</span>
		</a>
	</li>
{/snippet}

<div class="space-y-8 px-4 py-6 sm:px-8">
	{#if invites.length}
		<section>
			<h2 class="mb-3 heading text-lg">Invites for you</h2>
			<ul class="grid gap-3 sm:grid-cols-2">
				{#each invites as n (n.id)}{@render card(n)}{/each}
			</ul>
		</section>
	{/if}
	{#if toMark.length}
		<section>
			<h2 class="mb-3 heading text-lg">How did it go?</h2>
			<ul class="grid gap-3 sm:grid-cols-2">
				{#each toMark as n (n.id)}{@render card(n)}{/each}
			</ul>
		</section>
	{/if}
	<section>
		<h2 class="mb-3 heading text-lg">Upcoming nights</h2>
		{#if upcoming.length}
			<ul class="grid gap-3 sm:grid-cols-2">
				{#each upcoming as n (n.id)}{@render card(n)}{/each}
			</ul>
		{:else}
			<p class="font-hand text-lg text-paper-dim">Nothing planned yet.</p>
		{/if}
	</section>
</div>

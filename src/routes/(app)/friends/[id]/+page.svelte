<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import PosterTile from '#lib/components/PosterTile.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';

	let { data, form } = $props();
</script>

<svelte:head><title>{data.friend.name}’s watchlist · Remote Rights</title></svelte:head>

<div class="px-4 pt-6 sm:px-8">
	<a href="/friends" class="text-sm text-hex-300">← Friends</a>
	<div class="mt-3 flex items-center gap-3">
		<Avatar avatar={data.friend.avatar} name={data.friend.name} size="size-12" />
		<div>
			<h1 class="heading text-2xl">{data.friend.name}’s watchlist</h1>
			<p class="text-sm text-paper-dim">
				{data.movies.length}
				{data.movies.length === 1 ? 'movie' : 'movies'}
			</p>
		</div>
		<a href="/nights/new?friend={data.friend.id}" class="ml-auto btn shrink-0 whitespace-nowrap">
			Plan a night
		</a>
	</div>
	{#if form?.message}<p class="mt-3 text-sm text-ember-300" role="alert">{form.message}</p>{/if}

	{#if !data.movies.length}
		<p class="mt-6 text-paper-dim">{data.friend.name} hasn’t added any movies yet.</p>
	{:else}
		<ul class="mt-6 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 lg:grid-cols-6">
			{#each data.movies as m (m.id)}
				<li class="flex flex-col">
					<PosterTile
						movie={m}
						href="/movie/{m.id}"
						size="lg"
						note={m.seen ? 'You’ve seen it' : m.mine ? 'On yours too' : null}
					/>
					{#if !m.mine && !m.seen}
						<form method="POST" action="?/add" use:enhance class="mt-1.5">
							<input type="hidden" name="id" value={m.id} />
							<button class="btn-ghost w-full px-2 py-1.5 text-xs">＋ Add to mine</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<TmdbCredit />

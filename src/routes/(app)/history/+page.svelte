<script lang="ts">
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { enhance } from '$app/forms';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import { tmdbImage } from '#lib/tmdb-images.ts';
	import { APP_TIMEZONE } from '#lib/time.ts';

	let { data } = $props();
	const date = new Intl.DateTimeFormat('en-GB', {
		timeZone: APP_TIMEZONE,
		day: 'numeric',
		month: 'short',
		year: 'numeric'
	});
</script>

<svelte:head><title>Watched · Remote Rights</title></svelte:head>

<div class="px-4 pt-6 sm:px-8">
	<a href="/watchlist" class="text-sm text-hex-300">← Watchlist</a>
	<div class="mt-2 flex flex-wrap items-center gap-2">
		<h1 class="mr-auto heading text-2xl">Watched</h1>
		<a href="/watchlist/import" class="btn-ghost">Import IMDb ratings</a>
	</div>

	{#if !data.history.length}
		<EmptyState
			art="empty-history"
			text="Nothing watched yet. Movies you mark as seen, or watch on a movie night, land here."
		/>
	{:else}
		<ul class="mt-4 divide-y divide-ink-700">
			{#each data.history as m (m.id)}
				<li class="flex items-center gap-3 py-3">
					<a href="/movie/{m.id}" class="w-12 shrink-0 rounded-[4px] p-[2px] brass">
						<img
							src={tmdbImage(m.posterPath, 'w92')}
							alt=""
							class="painterly aspect-[2/3] w-full rounded-[2px] object-cover"
						/>
					</a>
					<div class="min-w-0 flex-1">
						<a href="/movie/{m.id}" class="block truncate font-medium hover:text-brass-200">
							{m.title}
						</a>
						<p class="text-xs text-paper-dim">
							{m.year ?? ''} · watched {date.format(m.watchedAt)}{m.nightId
								? ' on a movie night'
								: ''}
						</p>
					</div>
					<form method="POST" action="?/unseen" use:enhance>
						<input type="hidden" name="id" value={m.id} />
						<button class="btn-ghost px-3 py-1.5 text-xs" aria-label="Mark {m.title} as not seen">
							Not seen
						</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<TmdbCredit />

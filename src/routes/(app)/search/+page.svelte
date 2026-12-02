<script lang="ts">
	import { enhance } from '$app/forms';
	import PosterTile from '#lib/components/PosterTile.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';

	let { data, form } = $props();
	let busy = $state<number | null>(null);

	const track = (id: number) => () => {
		busy = id;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = null;
		};
	};
</script>

<svelte:head><title>{data.q ? `${data.q} · ` : ''}Search · Remote Rights</title></svelte:head>

<div class="px-4 pt-6 sm:px-8">
	<h1 class="heading text-2xl">Find a movie</h1>
	<form method="GET" class="mt-4 flex gap-2" role="search" data-sveltekit-keepfocus>
		<label for="q" class="sr-only">Movie title</label>
		<input
			id="q"
			name="q"
			type="search"
			value={data.q}
			placeholder="Title, e.g. Dune"
			class="input"
			autocomplete="off"
		/>
		<button class="btn">Search</button>
	</form>

	{#if data.message}
		<p class="mt-4 text-sm text-ember-300" role="alert">{data.message}</p>
	{:else if form?.message}
		<p class="mt-4 text-sm text-ember-300" role="alert">{form.message}</p>
	{/if}

	{#if data.q && !data.message && !data.results.length}
		<p class="mt-6 text-paper-dim">No movies match “{data.q}”.</p>
	{/if}

	<ul class="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
		{#each data.results as r (r.id)}
			<li class="flex flex-col">
				<PosterTile
					movie={r}
					href="/movie/{r.id}"
					size="lg"
					note={r.seen ? 'Seen' : r.inWatchlist ? 'In your watchlist' : null}
				/>
				{#if r.year}<p class="text-[11px] text-paper-dim">{r.year}</p>{/if}
				{#if !r.inWatchlist && !r.seen}
					<div class="mt-2 flex gap-1.5">
						<form
							method="POST"
							action="?/add&q={encodeURIComponent(data.q)}"
							use:enhance={track(r.id)}
							class="flex-1"
						>
							<input type="hidden" name="id" value={r.id} />
							<button class="btn w-full px-2 py-2 text-xs" disabled={busy === r.id}>
								＋ Watchlist
							</button>
						</form>
						<form
							method="POST"
							action="?/seen&q={encodeURIComponent(data.q)}"
							use:enhance={track(r.id)}
						>
							<input type="hidden" name="id" value={r.id} />
							<button class="btn-ghost px-2 py-2 text-xs" disabled={busy === r.id}>Seen it</button>
						</form>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<TmdbCredit />

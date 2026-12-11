<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PosterTile from '#lib/components/PosterTile.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import { languageName, runtimeLabel } from '#lib/format.ts';
	import { BROWSE_LANGUAGES, BROWSE_SORTS, TMDB_GENRES } from '#lib/tmdb-genres.ts';

	let { data, form } = $props();
	const b = $derived(data.browse);
	// Actions keep the current query or browse filters, so the page reloads where it was.
	const action = (name: string) => `?/${name}&${page.url.searchParams}`;
	const pageHref = (n: number) => {
		const p = new URLSearchParams(page.url.search);
		p.set('page', String(n));
		return `?${p}`;
	};
	const submit = (e: Event) =>
		(e.currentTarget as HTMLSelectElement | HTMLInputElement).form?.requestSubmit();
	let busy = $state<number | null>(null);

	const track = (id: number) => () => {
		busy = id;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = null;
		};
	};
</script>

<svelte:head><title>{data.q ? `${data.q} · ` : ''}Browse · Remote Rights</title></svelte:head>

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

	{#if b}
		<h2 class="mt-6 heading text-lg">Or browse everything on TMDB</h2>
		<form
			method="GET"
			class="mt-2 flex flex-wrap items-end gap-2"
			aria-label="Browse filters"
			data-sveltekit-replacestate
			data-sveltekit-noscroll
			data-sveltekit-keepfocus
		>
			<label class="min-w-32 flex-1 sm:flex-none">
				<span class="label">Genre</span>
				<select name="genre" class="input py-2" onchange={submit}>
					<option value="">Any</option>
					{#each Object.keys(TMDB_GENRES) as g (g)}
						<option value={g} selected={b.filters.genre === g}>{g}</option>
					{/each}
				</select>
			</label>
			<label class="min-w-28 flex-1 sm:flex-none">
				<span class="label">Length</span>
				<select name="maxRuntime" class="input py-2" onchange={submit}>
					<option value="">Any</option>
					{#each [90, 120, 150, 180] as r (r)}
						<option value={r} selected={b.filters.maxRuntime === r}>Up to {runtimeLabel(r)}</option>
					{/each}
				</select>
			</label>
			<label class="w-24">
				<span class="label">From</span>
				<input
					name="minYear"
					type="number"
					min="1900"
					max="2100"
					placeholder="Year"
					class="input py-2"
					value={b.filters.minYear ?? ''}
					onchange={submit}
				/>
			</label>
			<label class="w-24">
				<span class="label">To</span>
				<input
					name="maxYear"
					type="number"
					min="1900"
					max="2100"
					placeholder="Year"
					class="input py-2"
					value={b.filters.maxYear ?? ''}
					onchange={submit}
				/>
			</label>
			<label class="min-w-28 flex-1 sm:flex-none">
				<span class="label">Language</span>
				<select name="lang" class="input py-2" onchange={submit}>
					<option value="">Any</option>
					{#each BROWSE_LANGUAGES as l (l)}
						<option value={l} selected={b.filters.language === l}>{languageName(l)}</option>
					{/each}
				</select>
			</label>
			<label class="min-w-32 flex-1 sm:flex-none">
				<span class="label">Sort</span>
				<select name="sort" class="input py-2" onchange={submit}>
					{#each Object.entries(BROWSE_SORTS) as [value, label] (value)}
						<option {value} selected={b.sort === value}>{label}</option>
					{/each}
				</select>
			</label>
			<label class="flex items-center gap-2 py-2 text-sm text-paper">
				<input
					type="checkbox"
					name="unseen"
					value="1"
					checked={b.unseen}
					onchange={submit}
					class="accent-ember-500"
				/>
				Not seen only
			</label>
			<noscript><button class="btn-ghost">Filter</button></noscript>
		</form>
	{/if}

	{#if data.message}
		<p class="mt-4 text-sm text-ember-300" role="alert">{data.message}</p>
	{:else if form?.message}
		<p class="mt-4 text-sm text-ember-300" role="alert">{form.message}</p>
	{/if}

	{#if b?.hidden}
		<p class="mt-4 text-xs text-paper-dim">
			Hid {b.hidden} movie{b.hidden === 1 ? '' : 's'} you’ve seen on this page.
		</p>
	{/if}

	{#if !data.message && !data.results.length}
		<p class="mt-6 text-paper-dim">
			{data.q
				? `No movies match “${data.q}”.`
				: b?.hidden
					? 'You’ve seen everything on this page.'
					: 'No movies fit these filters.'}
			<!-- An old link can point past the last page once TMDB's numbers shift. -->
			{#if b && b.page > 1}<a href={pageHref(1)} class="text-hex-300 underline">
					Back to page 1
				</a>{/if}
		</p>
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
						<form method="POST" action={action('add')} use:enhance={track(r.id)} class="flex-1">
							<input type="hidden" name="id" value={r.id} />
							<button class="btn w-full px-2 py-2 text-xs" disabled={busy === r.id}>
								＋ Watchlist
							</button>
						</form>
						<form method="POST" action={action('seen')} use:enhance={track(r.id)}>
							<input type="hidden" name="id" value={r.id} />
							<button class="btn-ghost px-2 py-2 text-xs" disabled={busy === r.id}>Seen it</button>
						</form>
					</div>
				{/if}
			</li>
		{/each}
	</ul>

	{#if b && b.totalPages > 1}
		<nav class="mt-8 flex items-center justify-center gap-4 text-sm" aria-label="Pages">
			{#if b.page > 1}<a href={pageHref(b.page - 1)} class="btn-ghost">← Previous</a>{/if}
			<span class="text-paper-dim">Page {b.page} of {b.totalPages}</span>
			{#if b.page < b.totalPages}<a href={pageHref(b.page + 1)} class="btn-ghost">Next →</a>{/if}
		</nav>
	{/if}
</div>

<TmdbCredit />

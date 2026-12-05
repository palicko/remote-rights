<script lang="ts">
	import PosterTile from '#lib/components/PosterTile.svelte';
	import Row from '#lib/components/Row.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import { SORTS } from '#lib/filters.ts';
	import { languageName, runtimeLabel } from '#lib/format.ts';
	import { tmdbImage } from '#lib/tmdb-images.ts';

	let { data } = $props();
	const hero = $derived(data.hero);
	const submit = (e: Event) =>
		(e.currentTarget as HTMLSelectElement | HTMLInputElement).form?.requestSubmit();
</script>

<svelte:head><title>Watchlist · Remote Rights</title></svelte:head>

{#if hero}
	<section class="relative overflow-hidden" aria-label="Featured">
		<img
			src={hero.backdropPath
				? tmdbImage(hero.backdropPath, 'w1280')
				: tmdbImage(hero.posterPath, 'w500')}
			alt=""
			class={[
				'painterly absolute inset-0 h-full w-full object-cover',
				!hero.backdropPath && 'scale-125 blur-2xl'
			]}
		/>
		<div class="paint-texture absolute inset-0 opacity-50 mix-blend-overlay"></div>
		<div class="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/70 to-transparent"></div>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/50"></div>
		<div
			class="absolute -top-32 -right-32 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(217_65_47/.35),transparent_65%)]"
		></div>
		<div
			class="relative flex min-h-[380px] items-end gap-5 px-4 pt-16 pb-8 sm:min-h-[460px] sm:px-8"
		>
			<div
				class="hidden w-40 shrink-0 rounded-lg p-1 shadow-[0_24px_50px_-12px_rgb(0_0_0/.9)] brass sm:block lg:w-48"
			>
				<img
					src={tmdbImage(hero.posterPath, 'w342')}
					alt=""
					class="painterly aspect-[2/3] w-full rounded-md object-cover"
				/>
			</div>
			<div class="max-w-xl">
				<p class="font-hand text-sm text-hex-300">
					{hero.favorite ? 'A favorite of yours' : 'From your watchlist'}
				</p>
				<h1 class="mt-1 font-display text-3xl leading-none font-black text-paper sm:text-5xl">
					{hero.title}
				</h1>
				<p class="mt-3 text-sm text-paper-dim">
					{[hero.year, runtimeLabel(hero.runtime), hero.genres.slice(0, 3).join(', ')]
						.filter(Boolean)
						.join(' · ')}
					{#if hero.rating}· <span class="text-brass-200">★ {hero.rating.toFixed(1)}</span>{/if}
				</p>
				{#if hero.tagline}<p class="mt-2 text-paper/90 italic">“{hero.tagline}”</p>{/if}
				<a href="/movie/{hero.id}" class="mt-5 btn-ghost">Details</a>
			</div>
		</div>
	</section>
{/if}

<div class="flex flex-wrap items-center gap-2 px-4 pt-6 sm:px-8">
	<h1 class={['mr-auto heading text-2xl', hero && 'sr-only']}>Your watchlist</h1>
	<a href="/search" class="btn-ghost">Search TMDB</a>
	<a href="/watchlist/import" class="btn-ghost">Import from IMDb</a>
	<a href="/history" class="btn-ghost">Watched</a>
</div>

{#if data.count === 0}
	<div class="mx-4 mt-6 panel p-6 text-center sm:mx-8">
		<img src="/art/graffiti-star.webp" alt="" class="mx-auto size-20 mix-blend-screen" />
		<h2 class="mt-2 heading text-xl">Nothing here yet</h2>
		<p class="mt-2 text-sm text-paper-dim">
			Search for movies you want to watch, or bring your IMDb watchlist along.
		</p>
		<div class="mt-5 flex flex-wrap justify-center gap-2">
			<a href="/search" class="btn">Search movies</a>
			<a href="/watchlist/import" class="btn-hex">Import a CSV</a>
		</div>
	</div>
{:else}
	<form
		method="GET"
		class="mt-4 flex flex-wrap items-end gap-2 px-4 sm:px-8"
		data-sveltekit-replacestate
		data-sveltekit-noscroll
		data-sveltekit-keepfocus
	>
		<label class="min-w-32 flex-1 sm:flex-none">
			<span class="label">Genre</span>
			<select name="genre" class="input py-2" onchange={submit}>
				<option value="">Any</option>
				{#each data.options.genres as g (g)}<option value={g} selected={data.filters.genre === g}>
						{g}
					</option>{/each}
			</select>
		</label>
		<label class="min-w-28 flex-1 sm:flex-none">
			<span class="label">Length</span>
			<select name="maxRuntime" class="input py-2" onchange={submit}>
				<option value="">Any</option>
				{#each [90, 120, 150, 180] as r (r)}
					<option value={r} selected={data.filters.maxRuntime === r}>
						Up to {runtimeLabel(r)}
					</option>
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
				value={data.filters.minYear ?? ''}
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
				value={data.filters.maxYear ?? ''}
				onchange={submit}
			/>
		</label>
		<label class="min-w-28 flex-1 sm:flex-none">
			<span class="label">Language</span>
			<select name="lang" class="input py-2" onchange={submit}>
				<option value="">Any</option>
				{#each data.options.languages as l (l)}<option
						value={l}
						selected={data.filters.language === l}
					>
						{languageName(l)}
					</option>{/each}
			</select>
		</label>
		<label class="min-w-32 flex-1 sm:flex-none">
			<span class="label">Sort</span>
			<select name="sort" class="input py-2" onchange={submit}>
				{#each Object.entries(SORTS) as [value, label] (value)}
					<option {value} selected={data.sort === value}>{label}</option>
				{/each}
			</select>
		</label>
		<noscript><button class="btn-ghost">Filter</button></noscript>
		{#if data.listing}<a href="/watchlist" class="pb-2.5 text-sm text-hex-300 underline">
				Back to shelves
			</a>{:else}<a href="/watchlist?sort=added" class="pb-2.5 text-sm text-hex-300 underline">
				All {data.count} movies
			</a>{/if}
	</form>

	{#if data.listing}
		<section class="mt-6 px-4 sm:px-8" aria-label="All movies">
			<h2 class="heading text-lg">
				{data.listing.length}
				{data.listing.length === 1 ? 'movie' : 'movies'}
			</h2>
			{#if data.listing.length}
				<ol class="mt-2 divide-y divide-ink-700">
					{#each data.listing as m (m.id)}
						<li>
							<a href="/movie/{m.id}" class="group flex items-center gap-3 py-2.5">
								<span class="w-12 shrink-0 rounded-[4px] p-[2px] brass">
									<img
										src={tmdbImage(m.posterPath, 'w92')}
										alt=""
										loading="lazy"
										class="painterly aspect-[2/3] w-full rounded-[2px] object-cover"
									/>
								</span>
								<span class="min-w-0 flex-1">
									<span class="block truncate font-medium group-hover:text-brass-200">
										{#if m.favorite}<span class="text-ember-300" aria-label="Favorite">♥</span>{/if}
										{m.title}
									</span>
									<span class="block truncate text-xs text-paper-dim">
										{[m.year, runtimeLabel(m.runtime), m.genres.slice(0, 2).join(', ')]
											.filter(Boolean)
											.join(' · ')}
									</span>
								</span>
								{#if m.rating}
									<span class="shrink-0 text-sm font-semibold text-brass-200 tabular-nums">
										★ {m.rating.toFixed(1)}
									</span>
								{/if}
							</a>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="mt-2 text-sm text-paper-dim">Nothing on your watchlist fits these filters.</p>
			{/if}
		</section>
	{:else}
		{#if data.favorites.length}
			<Row title="Favorites">
				{#each data.favorites as m (m.id)}<PosterTile movie={m} href="/movie/{m.id}" />{/each}
			</Row>
		{/if}
		<Row title="Recently added">
			{#each data.recent as m (m.id)}<PosterTile movie={m} href="/movie/{m.id}" />{/each}
		</Row>
		{#each data.genres as [genre, movies] (genre)}
			<Row title={genre}>
				{#each movies as m (m.id)}<PosterTile movie={m} href="/movie/{m.id}" />{/each}
			</Row>
		{/each}
	{/if}
{/if}

<TmdbCredit />

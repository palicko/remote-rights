<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { backOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { enhance, type SubmitFunction } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import PosterTile from '#lib/components/PosterTile.svelte';
	import Row from '#lib/components/Row.svelte';
	import { applyFilters, filterOptions, SORTS, sortMovies, type Sort } from '#lib/filters.ts';
	import MovieListItem from '#lib/components/MovieListItem.svelte';
	import { languageName, runtimeLabel } from '#lib/format.ts';
	import { HAND_SIZE } from '#lib/game/rules.ts';
	import { nightWhen } from '#lib/time.ts';
	import { tmdbImage } from '#lib/tmdb-images.ts';

	let { data, form } = $props();

	const me = $derived(data.me.id);
	const n = $derived(data.night);
	const r = $derived(n.round);
	const person = (id: string | null) => data.people.find((p) => p.id === id);
	const picker = $derived(person(n.pickerId));
	const other = $derived(person(data.otherId));
	const otherName = $derived(other?.name ?? 'Your friend');
	const iPick = $derived(n.pickerId === me);
	const isOpen = $derived(n.status === 'invited' || n.status === 'accepted');
	const when = $derived(nightWhen(n));
	const movieOf = (id: string | number | null) => (id === null ? null : data.table[Number(id)]);
	const pickMovie = $derived(movieOf(r.pick));
	const vetoedMovie = $derived(movieOf(r.jokered));

	// --- Picker's tray ---
	const need = $derived(r.phase === 'replacing' ? 1 : HAND_SIZE);
	let tray = $state<number[]>([]);
	// A new phase (often from the other person, via SSE) starts with an empty tray. Depend on the
	// phase string, not `r`: every data refresh brings a new round object and would wipe the tray.
	const phase = $derived(r.phase);
	$effect.pre(() => {
		void phase;
		tray = [];
	});
	const handPick = $derived(!!data.rows && (r.phase === 'dealing' || n.mode === 'hand'));
	const toggle = (id: number) =>
		(tray = tray.includes(id) ? tray.filter((t) => t !== id) : [...tray, id].slice(-need));
	const kept = $derived(r.hand.filter((id) => id !== r.jokered).map(Number));
	const slots = $derived(r.phase === 'replacing' ? [...kept, ...tray] : tray);

	let filters = $state({ genre: '', maxRuntime: '', lang: '', minYear: '', maxYear: '' });
	let sort = $state<Sort>('added');
	// Shelves scroll sideways, which gets slow on a long watchlist; the list shows everything at once.
	let listView = $state(false);
	const all = $derived(data.rows?.watchlist ?? []);
	// A movie can leave the watchlist mid-deal (Seen it / Remove in the details sheet); drop it from
	// the tray too, or it would sit there unremovable and the deal would be rejected.
	$effect.pre(() => {
		const ids = new Set(all.map((m) => m.id));
		if (tray.some((id) => !ids.has(id))) tray = tray.filter((id) => ids.has(id));
	});
	const options = $derived(filterOptions(all));
	const shown = $derived(
		applyFilters(all, {
			genre: filters.genre || undefined,
			maxRuntime: Number(filters.maxRuntime) || undefined,
			language: filters.lang || undefined,
			minYear: Number(filters.minYear) || undefined,
			maxYear: Number(filters.maxYear) || undefined
		})
	);
	const listed = $derived(listView ? sortMovies(shown, sort) : []);
	const locked = $derived(new Set(data.rows?.locked ?? []));
	const seen = $derived(new Set(data.rows?.friendSeen ?? []));
	const outTonight = $derived(
		new Set([...r.hand, r.jokered].filter((x) => x !== null).map(Number))
	);
	const noteFor = (id: number) =>
		locked.has(id)
			? 'Picked for another night'
			: outTonight.has(id)
				? id === Number(r.jokered)
					? 'Vetoed tonight'
					: 'On the table'
				: seen.has(id)
					? `${otherName} has seen it`
					: null;

	// --- Motion ---
	const reduced = () => prefersReducedMotion.current;
	const enter = (node: Element, { i = 0 } = {}) =>
		reduced()
			? fade(node, { duration: 200 })
			: fly(node, { y: 40, delay: i * 120, duration: 600, easing: backOut });

	// Big moments play on the transition itself, live for both players, not on every page load.
	let joker = $state(false);
	let lastPhase: string | null = null;
	$effect(() => {
		const phase = r.phase;
		if (lastPhase === 'choosing' && phase === 'replacing' && !reduced()) {
			joker = true;
			navigator.vibrate?.([40, 60, 120]);
			setTimeout(() => (joker = false), 1800);
		}
		if (lastPhase && lastPhase !== 'picked' && phase === 'picked') {
			navigator.vibrate?.([30, 40, 30, 40, 200]);
		}
		lastPhase = phase;
	});

	let busy = $state(false);
	const submit: SubmitFunction = () => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	};
	let vetoing = $state<number | null>(null);
	// The glitch plays before the request goes out; the next page data replaces the tile.
	const vetoSubmit: SubmitFunction = async ({ formData }) => {
		vetoing = Number(formData.get('movie'));
		busy = true;
		if (!reduced()) await new Promise((r) => setTimeout(r, 550));
		return async ({ update }) => {
			await update({ reset: false });
			vetoing = null;
			busy = false;
		};
	};
</script>

<svelte:head><title>Movie night · {when} · Remote Rights</title></svelte:head>

<div class={['relative', data.rows && 'pb-40']}>
	{#if joker}
		<div
			class="joker-moment pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-hidden bg-ink-950/85 backdrop-blur-sm"
			role="status"
		>
			<img
				src="/art/hextech-burst.webp"
				alt=""
				class="burst absolute w-[160vmin] max-w-none opacity-80 mix-blend-screen"
			/>
			<div class="mask relative flex flex-col items-center">
				<img
					src="/art/joker-art.webp"
					alt=""
					class="w-56 rounded-2xl shadow-[0_0_80px_rgb(52_211_195/.6)] ring-2 ring-hex-400 sm:w-72"
				/>
				<p
					class="-mt-6 -rotate-6 font-hand text-6xl text-neon-400 drop-shadow-[0_0_18px_rgb(255_63_180/.8)]"
				>
					Veto!
				</p>
				<p class="mt-2 text-paper">
					{iPick
						? `${otherName} played the Joker on ${vetoedMovie?.title}`
						: `The Joker takes ${vetoedMovie?.title}`}
				</p>
			</div>
		</div>
	{/if}
	<!-- Header -->
	<section class="relative overflow-hidden">
		<img
			src="/art/lounge-backdrop.webp"
			alt=""
			class="absolute inset-0 h-full w-full object-cover opacity-40 blur-[2px]"
		/>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/40"></div>
		<div class="relative px-4 pt-6 pb-5 sm:px-8">
			<a href="/" class="text-xs text-paper-dim hover:text-paper">‹ Home</a>
			<p class="mt-2 font-hand text-hex-300">{when}</p>
			<h1 class="heading text-2xl sm:text-3xl">
				{n.genre ? `${n.genre} night` : 'Movie night'} with {otherName}
			</h1>
			{#if picker && n.status !== 'declined' && n.status !== 'expired'}
				<div class="mt-4 flex flex-wrap items-center gap-2 text-sm text-paper-dim">
					<span class="relative mr-2">
						<Avatar avatar={picker.avatar} name={picker.name} size="size-10" />
						<img
							src="/art/remote.webp"
							alt=""
							class="float absolute -right-2 -bottom-2 h-7 w-auto drop-shadow-[0_0_8px_rgb(52_211_195/.7)]"
						/>
					</span>
					<span>
						<strong class="text-paper">{iPick ? 'You hold' : `${picker.name} holds`}</strong>
						the remote
					</span>
					{#if isOpen && r.phase === 'dealing' && other}
						<form method="POST" action="?/picker" use:enhance={submit}>
							<input type="hidden" name="picker" value={iPick ? other.id : me} />
							<button class="text-xs text-hex-300 underline decoration-dotted" disabled={busy}>
								{iPick ? `Let ${other.name} pick` : 'I’ll pick instead'}
							</button>
						</form>
					{/if}
				</div>
			{/if}
		</div>
	</section>

	{#if form?.message}
		<p
			class="mx-4 mb-3 rounded-lg bg-ember-500/15 px-4 py-3 text-sm text-ember-200 ring-1 ring-ember-400/50 sm:mx-8"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	{#if n.status === 'invited'}
		<section class="px-4 sm:px-8">
			<div class="relative max-w-lg overflow-hidden panel p-5">
				<img
					src="/art/remote.webp"
					alt=""
					class="float pointer-events-none absolute -top-3 -right-3 h-36 w-auto opacity-90 drop-shadow-[0_0_24px_rgb(52_211_195/.45)]"
				/>
				{#if n.createdBy === me}
					<p class="relative pr-20 font-hand text-xl text-paper-dim">
						Waiting for {otherName} to accept…
					</p>
				{:else}
					<p class="relative font-hand text-hex-300">You’re invited</p>
					<h2 class="relative pr-20 heading text-2xl">
						{otherName} wants {n.genre ? `a ${n.genre} night` : 'a movie night'}
					</h2>
					<p class="mt-1 text-paper-dim">
						{when}. {picker?.id === me
							? 'You pick the movies.'
							: `${picker?.name} picks the movies.`}
					</p>
					{#if data.pickerNote}
						<p
							class="mt-3 rounded-md bg-neon-500/10 px-3 py-2 text-sm text-neon-300 ring-1 ring-neon-400/40"
						>
							{data.pickerNote}
						</p>
					{/if}
					<div class="relative mt-5 flex gap-2">
						<form method="POST" action="?/accept" use:enhance={submit}>
							<button class="pulse-ring btn px-6" disabled={busy}>Accept</button>
						</form>
						<form method="POST" action="?/decline" use:enhance={submit}>
							<button class="btn-ghost" disabled={busy}>Decline</button>
						</form>
					</div>
				{/if}
			</div>
		</section>
	{:else if n.status === 'declined' || n.status === 'expired' || n.status === 'cancelled'}
		<section class="px-4 sm:px-8">
			<div class="max-w-lg panel p-5">
				<img src="/art/graffiti-x.webp" alt="" class="-mt-2 mb-1 w-16 mix-blend-screen" />
				<h2 class="heading text-lg">
					{n.status === 'declined'
						? 'Invite declined'
						: n.status === 'expired'
							? 'Invite expired'
							: 'Night cancelled'}
				</h2>
				<p class="mt-1 text-paper-dim">
					{n.status === 'expired'
						? 'Nobody accepted it before the day ended.'
						: 'This movie night won’t happen.'}
				</p>
				<a href="/nights/new?friend={data.otherId ?? ''}" class="mt-4 btn">Plan another night</a>
			</div>
		</section>
	{:else if pickMovie}
		<!-- Tonight's pick -->
		<section
			class="relative mx-4 overflow-hidden rounded-2xl px-6 py-10 text-center sm:mx-8"
			aria-live="polite"
		>
			<img
				src="/art/reveal-stage.webp"
				alt=""
				class="absolute inset-0 h-full w-full object-cover object-top opacity-80"
			/>
			<div class="paint-texture absolute inset-0 opacity-30 mix-blend-overlay"></div>
			<div
				class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/10"
			></div>
			<div class="relative flex flex-col items-center">
				<div>
					<img
						src="/art/graffiti-crown.webp"
						alt=""
						class="spray mx-auto -mb-3 w-24 mix-blend-screen"
						style:--d="200ms"
					/>
					<p
						class="spray font-hand text-3xl text-neon-400 drop-shadow-[0_0_14px_rgb(255_63_180/.7)] sm:text-4xl"
						style:--d="700ms"
					>
						{n.status === 'watched' ? 'Watched' : 'Tonight’s pick'}
					</p>
				</div>
				<div class="relative mt-4" in:enter={{ i: 1 }}>
					<img
						src="/art/hextech-burst.webp"
						alt=""
						class="reveal-burst pointer-events-none absolute top-1/2 left-1/2 w-[200%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-60 mix-blend-screen"
					/>
					<div
						class="relative w-48 rounded-lg p-1 shadow-[0_24px_50px_-12px_rgb(0_0_0/.9),0_0_40px_rgb(217_65_47/.25)] brass sm:w-60"
					>
						<img
							src={tmdbImage(pickMovie.posterPath, 'w500')}
							alt=""
							class="painterly aspect-[2/3] w-full rounded-md object-cover"
						/>
					</div>
				</div>
				<h2
					class="mt-5 font-display text-3xl font-black text-brass-200 sm:text-5xl"
					in:enter={{ i: 2 }}
				>
					{pickMovie.title}
				</h2>
				<p class="mt-2 text-paper-dim" in:enter={{ i: 3 }}>
					{[pickMovie.year, runtimeLabel(pickMovie.runtime), pickMovie.genres.join(', ')]
						.filter(Boolean)
						.join(' · ')}
				</p>
				{#if pickMovie.providers?.flatrate.length}
					<p class="mt-1 text-sm text-hex-300">
						Streaming on {pickMovie.providers.flatrate.map((p) => p.name).join(', ')}
						<span class="block text-[10px] text-paper-dim">Where-to-watch data by JustWatch</span>
					</p>
				{/if}
				<div class="mt-6 flex flex-wrap justify-center gap-2">
					<a href="/movie/{pickMovie.id}" class="btn-ghost">Details</a>
					{#if n.status === 'accepted'}
						{#if data.started}
							<form method="POST" action="?/watched" use:enhance={submit}>
								<button class="btn" disabled={busy}>We watched it</button>
							</form>
						{:else}
							<p class="w-full text-xs text-paper-dim">Mark it watched once the night starts.</p>
						{/if}
					{:else}
						<a href="/nights/new?friend={data.otherId ?? ''}" class="btn">Plan the next night</a>
					{/if}
				</div>
			</div>
		</section>
	{:else}
		<!-- Accepted, nothing picked yet -->
		{#if r.phase === 'dealing' && !iPick}
			<section class="mt-8 px-4 text-center sm:px-8" aria-live="polite">
				<div class="flex justify-center gap-3" aria-hidden="true">
					{#each [-4, 0, 4] as r, i (i)}
						<img
							src="/art/card-back.webp"
							alt=""
							class="bob w-24 rounded-xl shadow-[0_18px_40px_-12px_rgb(0_0_0/.9)] sm:w-32"
							style:--i={i}
							style:--r="{r}deg"
						/>
					{/each}
				</div>
				<p class="mt-6 font-hand text-2xl text-paper-dim">
					{picker?.name ?? 'The picker'} is picking three…
				</p>
				<p class="mt-1 text-sm text-paper-dim">You’ll get a notification when they land.</p>
			</section>
		{:else if r.phase !== 'dealing'}
			<section class="px-4 sm:px-8" aria-label="Tonight’s three">
				<p class="mb-3 text-sm text-paper-dim">
					{#if n.mode === 'random'}<span class="text-hex-300">Dealt at random.</span>{/if}
					{#if r.phase === 'replacing'}
						{iPick
							? `${otherName} vetoed ${vetoedMovie?.title}. ${n.mode === 'hand' ? 'Choose a replacement below.' : 'Shuffle one replacement.'}`
							: `${picker?.name} is finding a replacement…`}
					{:else if iPick}
						Waiting for {otherName} to choose.
					{:else}
						{r.jokerUsed ? 'No veto left. Pick one.' : 'Pick one, or veto the one you like least.'}
					{/if}
				</p>
				<div class="deal grid max-w-4xl gap-4 sm:grid-cols-3">
					{#each r.hand as id, i (id)}
						{@const m = movieOf(id)}
						{@const isVetoed = r.phase === 'replacing' && id === r.jokered}
						{#if m}
							<div class="card" style:--i={i}>
								<article
									class={[
										'relative flex h-full gap-4 overflow-hidden panel p-3 sm:flex-col sm:p-4',
										vetoing === m.id && !reduced() && 'glitch',
										isVetoed && 'opacity-50 grayscale'
									]}
									aria-label={m.title}
								>
									<div class="paint-texture absolute inset-0 opacity-30 mix-blend-overlay"></div>
									<a
										href="/movie/{m.id}"
										class="relative w-28 shrink-0 self-start rounded-md p-[3px] brass sm:w-full"
										aria-label="{m.title} details"
									>
										<img
											src={tmdbImage(m.posterPath, 'w342')}
											alt=""
											class="painterly aspect-[2/3] w-full rounded-[3px] object-cover"
										/>
										{#if isVetoed}<img
												src="/art/graffiti-x.webp"
												alt=""
												class="absolute inset-0 m-auto size-3/4 mix-blend-screen"
											/>{/if}
									</a>
									<div class="relative flex min-w-0 flex-1 flex-col">
										<h2 class="font-display text-lg leading-tight font-bold text-brass-200">
											{m.title}
										</h2>
										<p class="mt-1 text-xs text-paper-dim">
											{[
												m.year,
												runtimeLabel(m.runtime),
												m.rating ? `★ ${m.rating.toFixed(1)}` : null
											]
												.filter(Boolean)
												.join(' · ')}
										</p>
										<p class="mt-1 text-xs text-paper-dim">
											{m.genres.join(', ')}{m.language && m.language !== 'en'
												? ` · ${languageName(m.language)}`
												: ''}
										</p>
										{#if m.tagline || m.overview}<p
												class="mt-2 line-clamp-2 text-sm text-paper/85 italic"
											>
												“{m.tagline || m.overview}”
											</p>{/if}
										{#if isVetoed}
											<p class="mt-auto pt-3 text-sm text-hex-300">
												Vetoed. {iPick ? 'Replace it.' : 'Waiting for a replacement.'}
											</p>
										{:else if r.phase === 'choosing' && !iPick}
											<div class="mt-auto flex flex-wrap gap-2 pt-3">
												<form method="POST" action="?/pick" use:enhance={submit} class="flex-1">
													<input type="hidden" name="movie" value={m.id} />
													<button class="btn w-full" disabled={busy}>Watch this</button>
												</form>
												{#if !r.jokerUsed}
													<form method="POST" action="?/veto" use:enhance={vetoSubmit}>
														<input type="hidden" name="movie" value={m.id} />
														<button
															class="btn-hex py-1.5 pl-1.5"
															disabled={busy}
															aria-label="Veto {m.title}"
														>
															<img
																src="/art/joker-art.webp"
																alt=""
																class="size-7 rounded-full object-cover object-[50%_30%] shadow-[0_0_12px_rgb(52_211_195/.6)] ring-2 ring-hex-400"
															/>
															Veto
														</button>
													</form>
												{/if}
											</div>
										{/if}
									</div>
								</article>
								<div class="back" aria-hidden="true"></div>
							</div>
						{/if}
					{/each}
				</div>
			</section>
		{/if}

		{#if data.rows && handPick}
			<!-- Picker's rows -->
			<form
				class="mt-6 flex flex-wrap gap-2 px-4 sm:px-8"
				aria-label="Filters"
				onsubmit={(e) => e.preventDefault()}
			>
				{#if n.genre}
					<!-- The server already limits the list to the theme; other genres here would only confuse. -->
					<span
						class="rounded-full bg-hex-500/15 px-3 py-1.5 text-sm text-hex-200 ring-1 ring-hex-400/40"
					>
						{n.genre} only
					</span>
				{:else}
					<select class="input w-auto py-1.5 text-sm" bind:value={filters.genre} aria-label="Genre">
						<option value="">All genres</option>
						{#each options.genres as g (g)}<option value={g}>{g}</option>{/each}
					</select>
				{/if}
				<select
					class="input w-auto py-1.5 text-sm"
					bind:value={filters.maxRuntime}
					aria-label="Runtime"
				>
					<option value="">Any length</option>
					{#each [90, 120, 150, 180] as m (m)}<option value={String(m)}>
							Up to {runtimeLabel(m)}
						</option>{/each}
				</select>
				<select class="input w-auto py-1.5 text-sm" bind:value={filters.lang} aria-label="Language">
					<option value="">Any language</option>
					{#each options.languages as l (l)}<option value={l}>{languageName(l)}</option>{/each}
				</select>
				<input
					class="input w-28 py-1.5 text-sm"
					type="number"
					min="1900"
					max="2100"
					placeholder="From year"
					bind:value={filters.minYear}
					aria-label="From year"
				/>
				<input
					class="input w-28 py-1.5 text-sm"
					type="number"
					min="1900"
					max="2100"
					placeholder="To year"
					bind:value={filters.maxYear}
					aria-label="To year"
				/>
				{#if listView}
					<select class="input w-auto py-1.5 text-sm" bind:value={sort} aria-label="Sort">
						{#each Object.entries(SORTS) as [value, label] (value)}
							<option {value}>{label}</option>
						{/each}
					</select>
				{/if}
				{#if all.length}
					<button
						type="button"
						class="text-sm text-hex-300 underline"
						onclick={() => (listView = !listView)}
					>
						{listView ? 'Back to shelves' : `All ${all.length} movies`}
					</button>
				{/if}
			</form>
			{#if !all.length}
				<p class="mt-6 px-4 text-paper-dim sm:px-8">
					Your watchlist is empty. <a href="/search" class="text-hex-300 underline">Add movies</a> first.
				</p>
			{:else if listView}
				<section class="mt-6 px-4 sm:px-8" aria-label="All movies">
					<h2 class="heading text-lg">
						{listed.length}
						{listed.length === 1 ? 'movie' : 'movies'}
					</h2>
					{#if listed.length}
						<ol class="mt-2 divide-y divide-ink-700">
							{#each listed as m (m.id)}
								<MovieListItem
									movie={m}
									status={tray.includes(m.id)
										? 'chosen'
										: m.id === Number(r.jokered)
											? 'vetoed'
											: null}
									note={noteFor(m.id)}
									disabled={locked.has(m.id) || outTonight.has(m.id)}
									onclick={() => toggle(m.id)}
									detailsHref="/movie/{m.id}"
								/>
							{/each}
						</ol>
					{:else}
						<p class="mt-2 text-sm text-paper-dim">Nothing on your watchlist fits these filters.</p>
					{/if}
				</section>
			{:else}
				{#each [{ title: 'Favorites', movies: shown.filter((m) => m.favorite) }, { title: 'Your watchlist', movies: shown }] as row (row.title)}
					{#if row.movies.length}
						<Row title={row.title}>
							{#each row.movies as m (m.id)}
								<PosterTile
									movie={m}
									status={tray.includes(m.id)
										? 'chosen'
										: m.id === Number(r.jokered)
											? 'vetoed'
											: null}
									note={noteFor(m.id)}
									disabled={locked.has(m.id) || outTonight.has(m.id)}
									onclick={() => toggle(m.id)}
									detailsHref="/movie/{m.id}"
								/>
							{/each}
						</Row>
					{/if}
				{/each}
			{/if}
		{/if}

		{#if data.rows}
			<!-- Tonight tray: above the mobile tab bar -->
			<section
				class="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-20 border-t border-brass-400/40 bg-ink-900/95 px-4 py-3 backdrop-blur-md sm:bottom-0 sm:px-8"
				aria-label="Tonight"
				aria-live="polite"
			>
				<div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
					<div class="text-sm leading-tight">
						<p class="font-semibold text-paper">Tonight’s three</p>
						<p class="text-xs text-paper-dim">
							{r.phase === 'replacing'
								? `Replace ${vetoedMovie?.title}.`
								: `Choose ${HAND_SIZE}, or shuffle.`}
						</p>
					</div>
					<div class="flex gap-1.5">
						{#each Array(HAND_SIZE) as _, slot (slot)}
							{@const m = movieOf(slots[slot] ?? null) ?? all.find((x) => x.id === slots[slot])}
							{#if m}
								<button
									type="button"
									class="h-14 w-10 rounded-[4px] p-[2px] brass disabled:cursor-default"
									disabled={!tray.includes(m.id)}
									aria-label={tray.includes(m.id) ? `Remove ${m.title}` : m.title}
									onclick={() => toggle(m.id)}
								>
									<img
										src={tmdbImage(m.posterPath, 'w92')}
										alt=""
										class="painterly h-full w-full rounded-[2px] object-cover"
									/>
								</button>
							{:else}
								<img
									src="/art/card-back.webp"
									alt=""
									class="h-14 w-10 rounded-[4px] object-cover opacity-35"
									aria-hidden="true"
								/>
							{/if}
						{/each}
					</div>
					<div class="ml-auto flex gap-2">
						{#if r.phase === 'dealing' || n.mode === 'random'}
							<form
								method="POST"
								action={r.phase === 'dealing' ? '?/shuffle' : '?/replace'}
								use:enhance={submit}
							>
								{#if r.phase === 'dealing'}
									<input type="hidden" name="genre" value={filters.genre} />
									<input type="hidden" name="maxRuntime" value={filters.maxRuntime} />
									<input type="hidden" name="lang" value={filters.lang} />
									<input type="hidden" name="minYear" value={filters.minYear} />
									<input type="hidden" name="maxYear" value={filters.maxYear} />
								{/if}
								<button class="btn-hex" disabled={busy}>✦ Shuffle {need}</button>
							</form>
						{/if}
						{#if handPick}
							<form
								method="POST"
								action={r.phase === 'dealing' ? '?/deal' : '?/replace'}
								use:enhance={submit}
							>
								{#each tray as id (id)}<input type="hidden" name="movie" value={id} />{/each}
								<button class="btn" disabled={busy || tray.length !== need}>
									{r.phase === 'replacing' ? 'Send replacement' : `Send to ${otherName}`}
								</button>
							</form>
						{/if}
					</div>
				</div>
			</section>
		{/if}
	{/if}

	{#if isOpen && !(n.status === 'invited' && n.createdBy !== me)}
		<form
			method="POST"
			action="?/cancel"
			use:enhance={submit}
			class="mt-10 px-4 text-center sm:px-8"
		>
			<button
				class="text-xs text-paper-dim underline decoration-dotted hover:text-ember-300"
				disabled={busy}
				onclick={(e) => !confirm('Cancel this movie night?') && e.preventDefault()}
			>
				Cancel this movie night
			</button>
		</form>
	{/if}
</div>

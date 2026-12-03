<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { PageData } from '../../routes/(app)/movie/[id]/$types';
	import { languageName, runtimeLabel } from '#lib/format.ts';
	import { tmdbImage } from '#lib/tmdb-images.ts';

	interface Props {
		data: PageData;
		message?: string | null;
		/** Set in the sheet: forms post to the movie route and refresh through this instead. */
		submit?: SubmitFunction;
		/** Heading id, so a dialog can point aria-labelledby at the title. */
		titleId?: string;
	}

	let { data, message = null, submit, titleId }: Props = $props();
	const m = $derived(data.movie);
	// The sheet lives on other routes, so its forms name the movie route explicitly.
	const action = (name: string) => (submit ? `/movie/${m.id}?/${name}` : `?/${name}`);
	const providerGroups = $derived(
		m.providers
			? (
					[
						['Stream', m.providers.flatrate],
						['Rent', m.providers.rent],
						['Buy', m.providers.buy]
					] as const
				).filter(([, list]) => list.length)
			: []
	);
	const names = (list: string[]) => list.join(list.length > 2 ? ', ' : ' and ');
</script>

<article>
	<section class="relative overflow-hidden">
		<img
			src={m.backdropPath ? tmdbImage(m.backdropPath, 'w1280') : tmdbImage(m.posterPath, 'w500')}
			alt=""
			class={[
				'painterly absolute inset-0 h-full w-full object-cover',
				!m.backdropPath && 'scale-125 opacity-60 blur-2xl'
			]}
		/>
		<div class="paint-texture absolute inset-0 opacity-40 mix-blend-overlay"></div>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/30"></div>

		<div
			class="relative flex flex-col gap-5 px-4 pt-10 pb-6 sm:flex-row sm:items-end sm:px-8 sm:pt-24"
		>
			<div
				class="w-36 shrink-0 self-start rounded-lg p-1 shadow-[0_24px_50px_-12px_rgb(0_0_0/.9)] brass sm:w-52"
			>
				<img
					src={tmdbImage(m.posterPath, 'w500')}
					alt="Poster of {m.title}"
					class="painterly aspect-[2/3] w-full rounded-md object-cover"
				/>
			</div>
			<div class="max-w-2xl">
				<h1
					id={titleId}
					class="font-display text-3xl leading-tight font-black text-paper sm:text-5xl"
				>
					{m.title}
				</h1>
				{#if m.originalTitle && m.originalTitle !== m.title}<p class="text-sm text-paper-dim">
						{m.originalTitle}
					</p>{/if}
				<p class="mt-2 text-sm text-paper-dim">
					{[m.year, runtimeLabel(m.runtime), m.genres.join(', '), languageName(m.language)]
						.filter(Boolean)
						.join(' · ')}
					{#if m.rating}· <span class="text-brass-200">★ {m.rating.toFixed(1)}</span>{/if}
				</p>
				{#if m.tagline}<p class="mt-2 text-paper/90 italic">“{m.tagline}”</p>{/if}

				<div class="mt-4 flex flex-wrap gap-2">
					{#if data.seen}
						<span
							class="rounded-lg bg-hex-500/15 px-3 py-2.5 text-sm font-semibold text-hex-200 ring-1 ring-hex-400/50"
						>
							✓ Seen
						</span>
						<form method="POST" action={action('unseen')} use:enhance={submit}>
							<input type="hidden" name="id" value={m.id} /><button class="btn-ghost">
								Not seen
							</button>
						</form>
					{:else if data.inWatchlist}
						<form method="POST" action={action('favorite')} use:enhance={submit}>
							<input type="hidden" name="id" value={m.id} />
							<input type="hidden" name="favorite" value={data.favorite ? '0' : '1'} />
							<button class={data.favorite ? 'btn' : 'btn-ghost'} aria-pressed={data.favorite}>
								{data.favorite ? '♥ Favorite' : '♡ Favorite'}
							</button>
						</form>
						<form method="POST" action={action('seen')} use:enhance={submit}>
							<input type="hidden" name="id" value={m.id} /><button class="btn-hex">Seen it</button>
						</form>
						<form method="POST" action={action('remove')} use:enhance={submit}>
							<input type="hidden" name="id" value={m.id} /><button class="btn-ghost">
								Remove
							</button>
						</form>
					{:else}
						<form method="POST" action={action('add')} use:enhance={submit}>
							<input type="hidden" name="id" value={m.id} /><button class="btn">
								＋ Watchlist
							</button>
						</form>
						<form method="POST" action={action('seen')} use:enhance={submit}>
							<input type="hidden" name="id" value={m.id} /><button class="btn-hex">Seen it</button>
						</form>
					{/if}
					{#if m.trailerKey}
						<a
							class="btn-ghost"
							href="https://www.youtube.com/watch?v={m.trailerKey}"
							target="_blank"
							rel="noopener noreferrer"
						>
							▶ Trailer
						</a>
					{/if}
					{#if m.imdbId}
						<a
							class="btn-ghost"
							href="https://www.imdb.com/title/{m.imdbId}/"
							target="_blank"
							rel="noopener noreferrer"
						>
							IMDb ↗
						</a>
					{/if}
				</div>
				{#if message}<p class="mt-2 text-sm text-ember-300" role="alert">{message}</p>{/if}
				{#if data.friendsSeen.length}<p class="mt-3 text-sm text-hex-300">
						{names(data.friendsSeen)}
						{data.friendsSeen.length === 1 ? 'has' : 'have'} seen it
					</p>{/if}
				{#if data.friendsWant.length}<p class="mt-1 text-sm text-brass-200">
						On {names(data.friendsWant.map((n) => `${n}’s`))} watchlist
					</p>{/if}
			</div>
		</div>
	</section>

	<div class="grid gap-6 px-4 pb-6 sm:grid-cols-[2fr_1fr] sm:px-8">
		<div>
			{#if m.overview}<p class="leading-relaxed text-paper/90">{m.overview}</p>{/if}
			<dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
				{#if m.director}<dt class="text-paper-dim">Director</dt>
					<dd>{m.director}</dd>{/if}
				{#if m.cast.length}<dt class="text-paper-dim">Cast</dt>
					<dd>{m.cast.join(', ')}</dd>{/if}
			</dl>
		</div>

		<section class="self-start panel p-4" aria-label="Where to watch in Slovakia">
			<h2 class="heading">Where to watch in Slovakia</h2>
			{#if providerGroups.length}
				{#each providerGroups as [label, list] (label)}
					<h3 class="mt-3 text-xs font-semibold tracking-wide text-paper-dim uppercase">{label}</h3>
					<ul class="mt-1 flex flex-wrap gap-2">
						{#each list as p (p.name)}
							<li>
								<svelte:element
									this={m.providers?.link ? 'a' : 'span'}
									href={m.providers?.link ?? undefined}
									target="_blank"
									rel="noopener noreferrer"
									class="flex items-center gap-2 rounded-lg bg-ink-900/80 py-1 pr-2.5 pl-1 text-xs ring-1 ring-ink-600"
								>
									{#if p.logo}<img
											src={tmdbImage(p.logo, 'w92')}
											alt=""
											class="size-7 rounded-md"
										/>{:else}<span class="size-7 rounded-md bg-ink-700"></span>{/if}
									{p.name}
								</svelte:element>
							</li>
						{/each}
					</ul>
				{/each}
			{:else}
				<p class="mt-2 text-sm text-paper-dim">Not on any service in Slovakia right now.</p>
			{/if}
			<p class="mt-4 text-[11px] text-paper-dim">Streaming data by JustWatch</p>
		</section>
	</div>
</article>

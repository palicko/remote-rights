<script lang="ts">
	import { tmdbImage } from '#lib/tmdb-images.ts';

	export interface TileMovie {
		id: number;
		title: string;
		year: number | null;
		posterPath: string | null;
		rating: number | null;
		favorite?: boolean;
	}

	interface Props {
		movie: TileMovie;
		/** Link target; without it the tile is a button calling `onclick`. */
		href?: string;
		onclick?: () => void;
		/** Overlay for the movie's state tonight. */
		status?: 'chosen' | 'vetoed' | null;
		/** Small hextech line under the title, e.g. "Jana has seen it". */
		note?: string | null;
		size?: 'sm' | 'lg';
		/** Button tiles only: shown dimmed and can't be chosen (e.g. locked for another night). */
		disabled?: boolean;
		/** Button tiles only: a small ⓘ link to the movie (opens the details sheet). */
		detailsHref?: string;
	}

	let {
		movie,
		href,
		onclick,
		status = null,
		note = null,
		size = 'sm',
		disabled = false,
		detailsHref
	}: Props = $props();
	const label = $derived(
		`${movie.title}${movie.year ? `, ${movie.year}` : ''}${status === 'chosen' ? ', selected' : ''}${status === 'vetoed' ? ', vetoed' : ''}${note ? `, ${note}` : ''}`
	);
</script>

{#snippet body()}
	<div
		class={[
			'relative rounded-[6px] p-[3px] shadow-[0_10px_22px_-10px_rgb(0_0_0/.9)] transition duration-300 brass group-hover:-translate-y-1 group-focus-visible:-translate-y-1',
			status === 'vetoed' && 'opacity-45 grayscale'
		]}
	>
		<div class="relative aspect-[2/3] overflow-hidden rounded-[3px] bg-ink-800">
			<img
				src={tmdbImage(movie.posterPath, size === 'sm' ? 'w342' : 'w500')}
				alt=""
				loading="lazy"
				draggable="false"
				class="painterly h-full w-full object-cover transition duration-500 group-hover:scale-105"
			/>
			<div
				class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent"
			></div>
			{#if movie.rating}
				<span
					class="absolute bottom-1.5 left-1.5 rounded-full bg-ink-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-brass-200 ring-1 ring-brass-400/60"
				>
					★ {movie.rating.toFixed(1)}
				</span>
			{/if}
			{#if movie.favorite}
				<img
					src="/art/graffiti-heart.webp"
					alt=""
					class="absolute top-1 right-1 size-7 mix-blend-screen"
				/>
			{/if}
			{#if status === 'chosen'}
				<div class="absolute inset-0 grid place-items-center bg-ink-950/55">
					<span
						class="grid size-10 place-items-center rounded-full bg-ember-500 text-lg font-bold shadow-[0_0_20px_rgb(217_65_47/.7)]"
						aria-hidden="true"
					>
						✓
					</span>
				</div>
			{:else if status === 'vetoed'}
				<img
					src="/art/graffiti-x.webp"
					alt=""
					class="absolute inset-0 m-auto size-3/4 mix-blend-screen"
				/>
			{/if}
		</div>
	</div>
	<p class="mt-1.5 truncate text-xs font-medium text-paper">{movie.title}</p>
	{#if note}
		<p class="truncate text-[10px] text-hex-300">{note}</p>
	{/if}
{/snippet}

{#if href}
	<a
		{href}
		aria-label={label}
		class={[
			'group block shrink-0 snap-start text-left',
			size === 'sm' ? 'w-28 sm:w-36 lg:w-40' : 'w-full'
		]}
	>
		{@render body()}
	</a>
{:else}
	<!-- Wrapper so the details link can sit on the tile without nesting inside the button. -->
	<div class={['relative shrink-0 snap-start', size === 'sm' ? 'w-28 sm:w-36 lg:w-40' : 'w-full']}>
		<button
			type="button"
			{onclick}
			{disabled}
			aria-label={label}
			class="group block w-full text-left disabled:cursor-not-allowed disabled:opacity-50"
		>
			{@render body()}
		</button>
		{#if detailsHref}
			<a
				href={detailsHref}
				aria-label="{movie.title} details"
				class="absolute top-2 left-2 grid size-8 place-items-center rounded-full bg-ink-950/85 font-serif text-base font-bold text-brass-200 italic ring-1 ring-brass-400/70 backdrop-blur hover:text-paper"
			>
				i
			</a>
		{/if}
	</div>
{/if}

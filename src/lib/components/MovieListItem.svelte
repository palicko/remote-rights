<script lang="ts">
	import { runtimeLabel } from '#lib/format.ts';
	import { tmdbImage } from '#lib/tmdb-images.ts';
	import type { TileMovie } from './PosterTile.svelte';

	// The list-view twin of PosterTile: same props, so the shelves and the "All movies" list behave alike.
	interface Props {
		movie: TileMovie & { runtime: number | null; genres: string[] };
		/** Link target; without it the row is a button calling `onclick`. */
		href?: string;
		onclick?: () => void;
		status?: 'chosen' | 'vetoed' | null;
		note?: string | null;
		disabled?: boolean;
		detailsHref?: string;
	}

	let {
		movie: m,
		href,
		onclick,
		status = null,
		note = null,
		disabled = false,
		detailsHref
	}: Props = $props();
	const label = $derived(
		`${m.title}${m.year ? `, ${m.year}` : ''}${status === 'chosen' ? ', selected' : ''}${status === 'vetoed' ? ', vetoed' : ''}${note ? `, ${note}` : ''}`
	);
</script>

{#snippet body()}
	<span class="relative w-12 shrink-0 rounded-[4px] p-[2px] brass">
		<img
			src={tmdbImage(m.posterPath, 'w92')}
			alt=""
			loading="lazy"
			class={[
				'painterly aspect-[2/3] w-full rounded-[2px] object-cover',
				status === 'vetoed' && 'opacity-45 grayscale'
			]}
		/>
		{#if status === 'chosen'}
			<span
				class="absolute inset-0 m-auto grid size-7 place-items-center rounded-full bg-ember-500 text-sm font-bold shadow-[0_0_14px_rgb(217_65_47/.7)]"
				aria-hidden="true"
			>
				✓
			</span>
		{/if}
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
		{#if note}<span class="block truncate text-[11px] text-hex-300">{note}</span>{/if}
	</span>
	{#if m.rating}
		<span class="shrink-0 text-sm font-semibold text-brass-200 tabular-nums">
			★ {m.rating.toFixed(1)}
		</span>
	{/if}
{/snippet}

<li class="flex items-center gap-2">
	{#if href}
		<a {href} class="group flex min-w-0 flex-1 items-center gap-3 py-2.5">
			{@render body()}
		</a>
	{:else}
		<button
			type="button"
			{onclick}
			{disabled}
			aria-label={label}
			aria-pressed={status === 'chosen'}
			class={[
				'group flex min-w-0 flex-1 items-center gap-3 rounded-md py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50',
				status === 'chosen' && 'bg-ember-500/10'
			]}
		>
			{@render body()}
		</button>
		{#if detailsHref}
			<a
				href={detailsHref}
				aria-label="{m.title} details"
				class="grid size-8 shrink-0 place-items-center rounded-full bg-ink-950/85 font-serif text-base font-bold text-brass-200 italic ring-1 ring-brass-400/70 hover:text-paper"
			>
				i
			</a>
		{/if}
	{/if}
</li>

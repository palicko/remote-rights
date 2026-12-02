<script lang="ts">
	import type { Movie } from '#lib/prototype/mock.ts';

	interface Props {
		movie: Movie;
		/** Where the movie stands tonight; drives the overlay. */
		status?: 'chosen' | 'table' | 'vetoed' | null;
		friendName?: string;
		onclick: () => void;
	}

	let { movie, status = null, friendName = 'Your friend', onclick }: Props = $props();

	const labels = { chosen: 'In tonight’s three', table: 'On the table', vetoed: 'Vetoed tonight' };
</script>

<button
	class="group w-28 shrink-0 snap-start text-left sm:w-36 lg:w-44"
	aria-label="{movie.title}, {movie.year}{status ? `, ${labels[status]}` : ''}{movie.seenByFriend
		? `, ${friendName} has seen it`
		: ''}"
	{onclick}
>
	<!-- Thin brass frame: a gradient border so it reads as metal, not a flat outline. -->
	<div
		class={[
			'brass-frame relative rounded-[6px] p-[3px] transition duration-300 group-hover:-translate-y-1 group-focus-visible:-translate-y-1',
			status === 'vetoed' && 'opacity-45 grayscale'
		]}
	>
		<div class="relative aspect-[2/3] overflow-hidden rounded-[3px] bg-ink-800">
			<img
				src={movie.poster}
				alt=""
				loading="lazy"
				draggable="false"
				class="painterly h-full w-full object-cover transition duration-500 group-hover:scale-105"
			/>
			<div
				class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent"
			></div>

			<span
				class="absolute bottom-1.5 left-1.5 rounded-full bg-ink-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-brass-200 ring-1 ring-brass-400/60"
			>
				★ {movie.rating.toFixed(1)}
			</span>
			{#if movie.favorite}
				<img
					src="/art/graffiti-heart.webp"
					alt=""
					class="absolute top-1 right-1 size-7 mix-blend-screen"
				/>
			{/if}

			{#if status === 'chosen' || status === 'table'}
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
	{#if movie.seenByFriend}
		<p class="truncate text-[10px] text-hex-300">{friendName} has seen it</p>
	{/if}
</button>

<style>
	.brass-frame {
		background: linear-gradient(
			145deg,
			var(--color-brass-200),
			var(--color-brass-500) 35%,
			var(--color-brass-700) 60%,
			var(--color-brass-300)
		);
		box-shadow: 0 10px 22px -10px rgb(0 0 0 / 0.9);
	}
</style>

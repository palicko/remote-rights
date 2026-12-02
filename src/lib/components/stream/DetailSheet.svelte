<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { hours, type Movie } from '#lib/prototype/mock.ts';

	interface Props {
		movie: Movie;
		friendName: string;
		/** Null hides the action, e.g. when it isn't the picker's turn. */
		action: { label: string; disabled?: boolean; note?: string; onclick: () => void } | null;
		onclose: () => void;
	}

	let { movie, friendName, action, onclose }: Props = $props();
	let closeButton = $state<HTMLButtonElement>();

	$effect(() => closeButton?.focus());

	const slide = (node: Element) =>
		prefersReducedMotion.current
			? fade(node, { duration: 150 })
			: fly(node, { y: 80, duration: 350 });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-6">
	<button
		class="absolute inset-0 bg-ink-950/75 backdrop-blur-sm"
		aria-label="Close details"
		tabindex="-1"
		onclick={onclose}
		transition:fade={{ duration: 200 }}
	></button>

	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="detail-title"
		class="sheet relative w-full max-w-2xl overflow-hidden border-t-2 border-brass-400/70 bg-ink-900 sm:rounded-2xl sm:border-2"
		transition:slide
	>
		<img
			src={movie.poster}
			alt=""
			class="absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-2xl"
		/>
		<div class="paint-texture absolute inset-0 opacity-40 mix-blend-overlay"></div>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/80 to-ink-950/40"></div>

		<div
			class="relative flex gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:gap-6 sm:p-7"
		>
			<div class="brass w-28 shrink-0 self-start rounded-md p-[3px] sm:w-44">
				<img
					src={movie.poster}
					alt=""
					class="painterly aspect-[2/3] w-full rounded-[3px] object-cover"
				/>
			</div>

			<div class="min-w-0 flex-1">
				<h2
					id="detail-title"
					class="font-display text-xl leading-tight font-bold text-brass-200 sm:text-3xl"
				>
					{movie.title}
				</h2>
				<p class="mt-1 text-sm text-paper-dim">
					{movie.year} · {hours(movie.runtime)} · ★ {movie.rating.toFixed(1)}
				</p>
				<div class="mt-2 flex flex-wrap gap-1.5">
					{#each movie.genres as genre (genre)}
						<span class="rounded-full bg-ink-800/80 px-2 py-0.5 text-[11px] ring-1 ring-white/10">
							{genre}
						</span>
					{/each}
				</div>
				<p class="mt-3 text-sm text-paper/90 italic">“{movie.tagline}”</p>
				<p
					class="mt-3 inline-flex items-center gap-1.5 rounded-md bg-hex-500/15 px-2 py-1 text-xs text-hex-200 ring-1 ring-hex-400/40"
				>
					Where to watch: {movie.providers.join(', ')}
				</p>
				{#if movie.seenByFriend}
					<p class="mt-2 text-xs text-ember-200">{friendName} has already seen this.</p>
				{/if}

				<div class="mt-5 flex flex-wrap items-center gap-2">
					{#if action}
						<button
							class="rounded-lg bg-ember-500 px-4 py-2.5 text-sm font-semibold shadow-[0_0_22px_rgb(217_65_47/.45)] transition active:scale-[.98] disabled:bg-ink-700 disabled:text-paper-dim disabled:shadow-none"
							disabled={action.disabled}
							onclick={action.onclick}
						>
							{action.label}
						</button>
					{/if}
					<button
						bind:this={closeButton}
						class="rounded-lg px-4 py-2.5 text-sm text-paper-dim ring-1 ring-white/15"
						onclick={onclose}
					>
						Close
					</button>
				</div>
				{#if action?.note}
					<p class="mt-2 text-xs text-paper-dim">{action.note}</p>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.sheet {
		border-radius: 22px 26px 0 0 / 18px 22px 0 0;
		box-shadow: 0 -20px 60px rgb(0 0 0 / 0.7);
	}
	@media (min-width: 640px) {
		.sheet {
			border-radius: 18px 22px 16px 24px / 20px 16px 22px 18px;
		}
	}
	.brass {
		background: linear-gradient(
			145deg,
			var(--color-brass-200),
			var(--color-brass-500) 40%,
			var(--color-brass-700) 65%,
			var(--color-brass-300)
		);
	}
</style>

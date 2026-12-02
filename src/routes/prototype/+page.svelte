<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { backOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import {
		dealable,
		draw,
		HAND_SIZE,
		newRound,
		play,
		RuleError,
		type Action,
		type DealMode,
		type Phase,
		type Round
	} from '#lib/game/rules.ts';
	import { byId, hours, players, session, watchlist, type Movie } from '#lib/prototype/mock.ts';
	import PosterTile from '#lib/components/stream/PosterTile.svelte';
	import DetailSheet from '#lib/components/stream/DetailSheet.svelte';

	type Seat = 'picker' | 'friend';

	let round = $state<Round>(newRound());
	let mode = $state<DealMode>('hand');
	let tonight = $state<string[]>([]);
	let view = $state<Seat>('picker');
	let detail = $state<string | null>(null);
	let vetoing = $state<string | null>(null);
	let error = $state<string | null>(null);

	const picker = players.picker;
	const friend = players.friend;
	// Mock: the friend's list is a reordered subset of the same movies.
	const friendList = [
		'arrival',
		'her',
		'spirited',
		'knives',
		'lalaland',
		'godfather',
		'madmax'
	].map(byId);

	const actorOf = (phase: Phase): Seat | null =>
		phase === 'dealing' || phase === 'replacing'
			? 'picker'
			: phase === 'choosing'
				? 'friend'
				: null;

	const need = $derived(round.phase === 'replacing' ? 1 : HAND_SIZE);
	// The picker chooses from the rows only while dealing, or replacing in hand-pick mode.
	const canEdit = $derived(
		view === 'picker' &&
			(round.phase === 'dealing' || (round.phase === 'replacing' && mode === 'hand'))
	);
	const pool = $derived(dealable(round, watchlist));
	const featured = $derived(
		pool.find((m) => m.favorite && !tonight.includes(m.id)) ?? watchlist[0]
	);
	const picked = $derived(round.pick ? byId(round.pick) : null);
	const vetoed = $derived(round.jokered ? byId(round.jokered) : null);
	const keptOnTable = $derived(round.hand.filter((id) => id !== round.jokered));

	function statusOf(id: string) {
		if (round.phase !== 'dealing' && id === round.jokered) return 'vetoed';
		if (round.hand.includes(id)) return 'table';
		if (tonight.includes(id)) return 'chosen';
		return null;
	}

	function act(action: Action) {
		try {
			round = play(round, action);
			error = null;
			tonight = [];
			// One person clicks through both seats, so follow the turn.
			view = actorOf(round.phase) ?? view;
		} catch (e) {
			if (!(e instanceof RuleError)) throw e;
			error = e.message;
		}
	}

	function toggle(id: string) {
		tonight = tonight.includes(id)
			? tonight.filter((t) => t !== id)
			: [...tonight, id].slice(0, need);
	}

	function send() {
		if (round.phase === 'replacing') act({ type: 'replace', movie: tonight[0] });
		else {
			mode = 'hand';
			act({ type: 'deal', movies: tonight });
		}
	}

	// Random draw is final: it deals straight away, no preview, no reroll.
	function shuffle() {
		if (round.phase === 'dealing') mode = 'random';
		const ids = draw(pool, need).map((m) => m.id);
		act(
			round.phase === 'replacing'
				? { type: 'replace', movie: ids[0] }
				: { type: 'deal', movies: ids }
		);
	}

	function veto(id: string) {
		vetoing = id;
		setTimeout(
			() => {
				if (vetoing !== id) return; // reset during the glitch
				vetoing = null;
				act({ type: 'joker', movie: id });
			},
			prefersReducedMotion.current ? 0 : 550
		);
	}

	function reset() {
		round = newRound();
		tonight = [];
		detail = null;
		error = null;
		vetoing = null;
		view = 'picker';
	}

	function actionFor(movie: Movie) {
		if (!canEdit) return null;
		const status = statusOf(movie.id);
		if (status === 'vetoed' || status === 'table')
			return {
				label: 'Add to tonight',
				disabled: true,
				note: status === 'vetoed' ? 'Vetoed, so it’s out for tonight.' : 'Already on the table.',
				onclick: () => {}
			};
		if (status === 'chosen')
			return { label: 'Remove from tonight', onclick: () => toggle(movie.id) };
		const full = tonight.length >= need;
		return {
			label: round.phase === 'replacing' ? 'Use as replacement' : 'Add to tonight',
			disabled: full,
			note: full ? 'Tonight is full. Remove one first.' : undefined,
			onclick: () => {
				toggle(movie.id);
				detail = null;
			}
		};
	}

	const reduced = () => prefersReducedMotion.current;
	const enter = (node: Element, { i = 0 } = {}) =>
		reduced()
			? fade(node, { duration: 200 })
			: fly(node, { y: 40, delay: i * 120, duration: 600, easing: backOut });
	const leave = (node: Element) =>
		reduced() ? fade(node, { duration: 150 }) : fade(node, { duration: 300 });

	const rows = $derived([
		{ title: 'Your watchlist', movies: watchlist, accent: null },
		{
			title: 'Favorites ★',
			movies: watchlist.filter((m) => m.favorite),
			accent: '/art/graffiti-star.webp'
		},
		{ title: `${friend.name}’s watchlist`, movies: friendList, accent: null }
	]);
</script>

<svelte:head>
	<title>Remote Rights prototype</title>
</svelte:head>

<div class="grain relative min-h-dvh bg-ink-950 pb-44">
	<!-- Top bar -->
	<header
		class="topbar sticky top-0 z-30 flex items-center gap-3 bg-ink-950/80 px-4 py-3 backdrop-blur-md sm:px-8"
	>
		<a href="/" class="relative mr-auto">
			<span class="font-display text-lg font-black tracking-wide text-brass-300 sm:text-2xl">
				Remote Rights
			</span>
			<img
				src="/art/graffiti-arrow.webp"
				alt=""
				class="pointer-events-none absolute -bottom-3 left-6 w-24 -rotate-3 opacity-80 mix-blend-screen sm:w-32"
			/>
		</a>

		<span
			class="hidden rounded-full bg-ink-800/80 px-3 py-1 text-xs text-brass-200 ring-1 ring-brass-400/50 sm:inline"
		>
			{session.day} · {session.time}
		</span>

		<div
			class="flex rounded-full bg-ink-900/90 p-0.5 text-xs ring-1 ring-white/10"
			role="group"
			aria-label="Prototype: view as"
		>
			{#each ['picker', 'friend'] as const as seat (seat)}
				<button
					class={[
						'flex items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-0.5',
						view === seat ? 'bg-hex-400 text-ink-950' : 'text-paper-dim'
					]}
					aria-pressed={view === seat}
					onclick={() => (view = seat)}
				>
					<img src={players[seat].avatar} alt="" class="size-6 rounded-full object-cover" />
					{players[seat].name}
				</button>
			{/each}
		</div>
		<button class="text-xs text-paper-dim underline decoration-dotted" onclick={reset}>
			Reset
		</button>
	</header>

	{#if view === 'picker'}
		<!-- Hero -->
		<section
			class="relative -mt-[60px] min-h-[540px] overflow-hidden sm:min-h-[620px]"
			aria-label="Featured"
		>
			<img
				src="/art/hero-backdrop.webp"
				alt=""
				class="absolute inset-0 h-full w-full object-cover"
			/>
			<div class="paint-texture absolute inset-0 opacity-50 mix-blend-overlay"></div>
			<div
				class="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/70 to-transparent"
			></div>
			<div
				class="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/60"
			></div>
			<div
				class="absolute -top-32 -right-32 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(217_65_47/.35),transparent_65%)]"
			></div>

			{#key featured.id}
				<div
					class="relative flex min-h-[540px] items-end gap-5 px-4 pt-24 pb-10 sm:min-h-[620px] sm:px-8 lg:px-14"
					in:fade={{ duration: 400 }}
				>
					<div class="hero-frame hidden w-48 shrink-0 rounded-lg p-1 sm:block lg:w-60">
						<img
							src={featured.poster}
							alt=""
							class="painterly aspect-[2/3] w-full rounded-md object-cover"
						/>
					</div>
					<div class="max-w-xl">
						<p class="font-hand text-sm text-hex-300 sm:text-base">From your watchlist</p>
						<h1 class="mt-1 font-display text-4xl leading-none font-black text-paper sm:text-6xl">
							{featured.title}
						</h1>
						<p class="mt-3 text-sm text-paper-dim">
							{featured.year} · {hours(featured.runtime)} · {featured.genres.join(', ')} ·
							<span class="text-brass-200">★ {featured.rating.toFixed(1)}</span>
						</p>
						<p class="mt-2 text-paper/90 italic">“{featured.tagline}”</p>
						<div class="mt-5 flex flex-wrap gap-2">
							{#if canEdit}
								<button
									class="rounded-lg bg-ember-500 px-5 py-3 font-semibold shadow-[0_0_26px_rgb(217_65_47/.5)] transition active:scale-[.98] disabled:bg-ink-700 disabled:text-paper-dim disabled:shadow-none"
									disabled={tonight.length >= need}
									onclick={() => toggle(featured.id)}
								>
									＋ {round.phase === 'replacing' ? 'Use as replacement' : 'Add to tonight'}
								</button>
							{/if}
							<button
								class="rounded-lg bg-ink-900/70 px-5 py-3 font-semibold ring-1 ring-brass-400/60 backdrop-blur"
								onclick={() => (detail = featured.id)}
							>
								Details
							</button>
						</div>
					</div>
				</div>
			{/key}
		</section>

		{#if round.phase === 'replacing' && vetoed}
			<p
				class="mx-4 mb-2 rounded-lg bg-hex-500/15 px-4 py-3 text-sm text-hex-200 ring-1 ring-hex-400/40 sm:mx-8 lg:mx-14"
				role="status"
			>
				{friend.name} vetoed <em class="font-display not-italic">{vetoed.title}</em>.
				{mode === 'hand'
					? 'Choose a replacement from your rows.'
					: 'Shuffle one replacement below.'}
			</p>
		{/if}

		<!-- Rows -->
		{#each rows as row (row.title)}
			<section class="mt-6" aria-label={row.title}>
				<h2
					class="relative mb-2 px-4 font-display text-lg font-bold text-brass-200 sm:px-8 sm:text-xl lg:px-14"
				>
					{row.title}
					{#if row.accent}
						<img
							src={row.accent}
							alt=""
							class="absolute -top-3 ml-1 inline size-9 mix-blend-screen"
						/>
					{/if}
				</h2>
				<div
					class="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 sm:scroll-px-8 sm:gap-4 sm:px-8 lg:scroll-px-14 lg:px-14"
				>
					{#each row.movies as movie (movie.id)}
						<PosterTile
							{movie}
							status={statusOf(movie.id)}
							friendName={friend.name}
							onclick={() => (detail = movie.id)}
						/>
					{/each}
				</div>
			</section>
		{/each}
	{:else}
		<!-- Friend seat -->
		<section
			class="relative min-h-[calc(100dvh-60px)] overflow-hidden px-4 pt-6 pb-10 sm:px-8 lg:px-14"
		>
			<img
				src="/art/lounge-backdrop.webp"
				alt=""
				class="absolute inset-0 h-full w-full object-cover opacity-35 blur-sm"
			/>
			<div
				class="absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/85 to-ink-950"
			></div>

			<div class="relative mx-auto max-w-5xl">
				<div class="flex items-center gap-3">
					<img
						src={picker.avatar}
						alt=""
						class="size-12 rounded-full object-cover ring-2 ring-ember-400"
					/>
					<div>
						<h1 class="font-display text-xl font-bold text-paper sm:text-2xl">
							{#if round.phase === 'dealing'}
								{picker.name} is picking for {session.day}…
							{:else if round.phase === 'replacing'}
								{picker.name} is finding a replacement…
							{:else}
								{picker.name} picked 3 for {session.day}
							{/if}
						</h1>
						<p class="text-sm text-paper-dim">
							{#if mode === 'random' && round.phase !== 'dealing'}
								<span class="text-hex-300">Shuffled at random.</span>
							{/if}
							{round.jokerUsed ? 'No veto left. Pick one.' : '1 veto left.'}
						</p>
					</div>
				</div>

				{#if round.hand.length === 0}
					<p class="mt-16 text-center font-hand text-2xl text-paper-dim">
						Waiting for {picker.name}’s three…
					</p>
				{:else}
					<div class="mt-6 grid gap-4 sm:grid-cols-3">
						{#each round.hand as id, i (id)}
							{@const movie = byId(id)}
							{@const isVetoed = round.phase === 'replacing' && id === round.jokered}
							<article
								class={[
									'tile relative flex gap-4 overflow-hidden rounded-xl p-3 sm:flex-col sm:p-4',
									vetoing === id && !reduced() && 'glitch',
									isVetoed && 'opacity-50 grayscale'
								]}
								in:enter={{ i }}
								out:leave
								aria-label={movie.title}
							>
								<div class="paint-texture absolute inset-0 opacity-30 mix-blend-overlay"></div>
								<div class="relative w-28 shrink-0 rounded-md p-[3px] brass sm:w-full">
									<img
										src={movie.poster}
										alt=""
										class="painterly aspect-[2/3] w-full rounded-[3px] object-cover"
									/>
									{#if isVetoed}
										<img
											src="/art/graffiti-x.webp"
											alt=""
											class="absolute inset-0 m-auto size-3/4 mix-blend-screen"
										/>
									{/if}
								</div>
								<div class="relative flex min-w-0 flex-1 flex-col">
									<h2 class="font-display text-lg leading-tight font-bold text-brass-200">
										{movie.title}
									</h2>
									<p class="mt-1 text-xs text-paper-dim">
										{movie.year} · {hours(movie.runtime)} · ★ {movie.rating.toFixed(1)}
									</p>
									<p class="mt-1 text-xs text-paper-dim">
										{movie.genres.join(', ')} · {movie.providers[0]}
									</p>
									<p class="mt-2 line-clamp-2 text-sm text-paper/85 italic">“{movie.tagline}”</p>

									{#if isVetoed}
										<p class="mt-auto pt-3 text-sm text-hex-300">
											Vetoed. Waiting for a replacement.
										</p>
									{:else if round.phase === 'choosing'}
										<div class="mt-auto flex flex-wrap gap-2 pt-3">
											<button
												class="flex-1 rounded-lg bg-ember-500 px-3 py-2.5 text-sm font-semibold shadow-[0_0_20px_rgb(217_65_47/.45)] active:scale-[.98]"
												disabled={vetoing !== null}
												onclick={() => act({ type: 'pick', movie: id })}
											>
												Watch this
											</button>
											{#if !round.jokerUsed}
												<button
													class="flex items-center gap-1.5 rounded-lg py-1.5 pr-3 pl-1.5 text-sm font-semibold text-hex-200 ring-1 ring-hex-400/70 active:scale-[.98]"
													disabled={vetoing !== null}
													aria-label="Veto {movie.title}"
													onclick={() => veto(id)}
												>
													<img
														src="/art/joker-art.webp"
														alt=""
														class="veto-icon size-7 rounded-full object-cover object-[50%_30%] ring-2 ring-hex-400"
													/>
													Veto
												</button>
											{/if}
										</div>
									{/if}
								</div>
							</article>
						{/each}
					</div>
				{/if}

				{#if error}
					<p class="mt-4 text-center text-sm text-ember-300" role="alert">{error}</p>
				{/if}
			</div>
		</section>
	{/if}

	<!-- Tonight tray (picker) -->
	{#if view === 'picker' && !picked}
		<section
			class="tray fixed inset-x-0 bottom-0 z-30 bg-ink-900/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-8"
			aria-label="Tonight"
			aria-live="polite"
		>
			<div
				class="paint-texture pointer-events-none absolute inset-0 opacity-30 mix-blend-overlay"
			></div>
			<div class="relative mx-auto flex max-w-5xl flex-wrap items-center gap-3">
				<div class="flex items-center gap-2">
					<img
						src={picker.avatar}
						alt=""
						class="size-9 rounded-full object-cover ring-2 ring-ember-400"
					/>
					<div class="text-sm leading-tight">
						<p class="font-semibold text-paper">{picker.name} picks for {session.day}</p>
						<p class="text-xs text-paper-dim">
							{#if round.phase === 'dealing'}
								Choose {HAND_SIZE}, or shuffle.
							{:else if round.phase === 'replacing'}
								Replace <em>{vetoed?.title}</em>.
							{:else}
								Sent. {friend.name} is deciding.
							{/if}
						</p>
					</div>
				</div>

				<!-- Slots: kept movies stay visible while the picker fills the vetoed one. -->
				<div class="flex gap-1.5">
					{#each Array(HAND_SIZE) as _, slot (slot)}
						{@const id =
							round.phase === 'dealing'
								? tonight[slot]
								: round.phase === 'replacing'
									? [...keptOnTable, ...tonight][slot]
									: round.hand[slot]}
						{#if id}
							{@const removable = canEdit && tonight.includes(id)}
							<button
								class="relative h-14 w-10 rounded-[4px] p-[2px] brass disabled:cursor-default"
								disabled={!removable}
								aria-label={removable ? `Remove ${byId(id).title}` : byId(id).title}
								onclick={() => toggle(id)}
							>
								<img
									src={byId(id).poster}
									alt=""
									class="painterly h-full w-full rounded-[2px] object-cover"
								/>
							</button>
						{:else}
							<span
								class="h-14 w-10 rounded-[4px] border-2 border-dashed border-brass-400/40"
								aria-hidden="true"
							></span>
						{/if}
					{/each}
				</div>

				<div class="ml-auto flex gap-2">
					{#if round.phase === 'dealing' || (round.phase === 'replacing' && mode === 'random')}
						<button
							class="rounded-lg px-3 py-2.5 text-sm font-semibold text-hex-200 ring-1 ring-hex-400/70 active:scale-[.98]"
							onclick={shuffle}
						>
							✦ Shuffle {need}
						</button>
					{/if}
					{#if canEdit}
						<span class="relative">
							<button
								class="rounded-lg bg-ember-500 px-4 py-2.5 text-sm font-semibold shadow-[0_0_22px_rgb(217_65_47/.45)] active:scale-[.98] disabled:bg-ink-700 disabled:text-paper-dim disabled:shadow-none"
								disabled={tonight.length !== need}
								onclick={send}
							>
								{round.phase === 'replacing' ? 'Send replacement' : `Send to ${friend.name}`}
							</button>
							{#if tonight.length === need}
								<img
									src="/art/graffiti-arrow.webp"
									alt=""
									class="pointer-events-none absolute -top-7 -left-10 w-16 rotate-12 mix-blend-screen"
									transition:fade
								/>
							{/if}
						</span>
					{/if}
				</div>
			</div>
			{#if error}
				<p class="relative mt-1 text-center text-xs text-ember-300" role="alert">{error}</p>
			{/if}
		</section>
	{/if}

	{#if detail}
		{@const movie = byId(detail)}
		<DetailSheet
			{movie}
			friendName={friend.name}
			action={actionFor(movie)}
			onclose={() => (detail = null)}
		/>
	{/if}

	<!-- Tonight's pick -->
	{#if picked}
		<div
			class="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-ink-950 px-6 text-center"
			transition:fade={{ duration: 400 }}
		>
			<img
				src={picked.poster}
				alt=""
				class="absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-2xl"
			/>
			<div class="paint-texture absolute inset-0 opacity-40 mix-blend-overlay"></div>
			<div
				class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-ink-950/30"
			></div>

			<div class="relative flex flex-col items-center">
				<div class="relative" in:enter>
					<img src="/art/graffiti-crown.webp" alt="" class="mx-auto -mb-3 w-24 mix-blend-screen" />
					<p
						class="font-hand text-3xl text-neon-400 drop-shadow-[0_0_14px_rgb(255_63_180/.7)] sm:text-4xl"
					>
						Tonight’s pick
					</p>
				</div>
				<div class="hero-frame mt-4 w-52 rounded-lg p-1 sm:w-64" in:enter={{ i: 1 }}>
					<img
						src={picked.poster}
						alt=""
						class="painterly aspect-[2/3] w-full rounded-md object-cover"
					/>
				</div>
				<h2
					class="mt-6 font-display text-3xl font-black text-brass-200 sm:text-5xl"
					in:enter={{ i: 2 }}
				>
					{picked.title}
				</h2>
				<p class="mt-2 text-paper-dim" in:enter={{ i: 3 }}>
					{picked.year} · {hours(picked.runtime)} · {picked.genres.join(', ')}
				</p>
				<p class="mt-1 text-sm text-hex-300" in:enter={{ i: 3 }}>
					{session.day}
					{session.time} · on {picked.providers[0]}
				</p>
				<button
					class="mt-8 rounded-lg px-5 py-3 text-sm text-paper-dim ring-1 ring-white/15"
					onclick={reset}
				>
					Plan another night
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.topbar,
	.tray {
		border-color: transparent;
	}
	/* Brass trim lines: a gradient hairline reads as metal, a flat border doesn't. */
	.topbar::after,
	.tray::before {
		content: '';
		position: absolute;
		inset-inline: 0;
		height: 2px;
		background: linear-gradient(
			90deg,
			transparent,
			var(--color-brass-400) 20%,
			var(--color-brass-200) 50%,
			var(--color-brass-400) 80%,
			transparent
		);
		opacity: 0.7;
	}
	.topbar::after {
		bottom: 0;
	}
	.tray::before {
		top: 0;
	}
	.brass,
	.hero-frame {
		background: linear-gradient(
			145deg,
			var(--color-brass-200),
			var(--color-brass-500) 40%,
			var(--color-brass-700) 65%,
			var(--color-brass-300)
		);
	}
	.hero-frame {
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.6),
			0 24px 50px -12px rgb(0 0 0 / 0.9),
			0 0 40px rgb(217 65 47 / 0.25);
	}
	.tile {
		background: linear-gradient(160deg, rgb(30 39 57 / 0.9), rgb(11 16 27 / 0.95));
		box-shadow:
			inset 0 0 0 1px rgb(224 184 102 / 0.35),
			0 20px 40px -16px rgb(0 0 0 / 0.9);
	}
	.veto-icon {
		box-shadow: 0 0 12px rgb(52 211 195 / 0.6);
	}
	/* Hextech glitch on veto: jitter, colour split, then the tile fades out of the round. */
	.glitch {
		animation: glitch 550ms steps(2, end) both;
	}
	@keyframes glitch {
		0% {
			transform: translate(0);
			filter: none;
		}
		20% {
			transform: translate(-4px, 2px) skewX(-4deg);
			filter: hue-rotate(140deg) saturate(2);
		}
		40% {
			transform: translate(5px, -2px);
			clip-path: inset(10% 0 30% 0);
		}
		60% {
			transform: translate(-3px, 1px) skewX(3deg);
			filter: drop-shadow(0 0 18px rgb(52 211 195 / 0.9));
			clip-path: inset(40% 0 5% 0);
		}
		100% {
			transform: translate(0);
			opacity: 0.4;
			filter: grayscale(1);
			clip-path: none;
		}
	}
</style>

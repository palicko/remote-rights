<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import PosterTile from '#lib/components/PosterTile.svelte';
	import Row from '#lib/components/Row.svelte';
	import { runtimeLabel } from '#lib/format.ts';
	import { nightLine } from '#lib/game/status.ts';
	import { nightWhen } from '#lib/time.ts';
	import { tmdbImage } from '#lib/tmdb-images.ts';

	let { data } = $props();

	type N = (typeof data.nights)[number];
	const yourMove = (n: N) =>
		(n.status === 'invited' && !n.iCreated) ||
		(n.status === 'accepted' &&
			((n.iPick && (n.phase === 'dealing' || n.phase === 'replacing')) ||
				(!n.iPick && n.phase === 'choosing')));
	const line = (n: N) =>
		n.status === 'accepted' && n.past
			? n.pick
				? `Did you watch ${n.pick.title}?`
				: 'Nothing was picked. Cancel it?'
			: nightLine({
					status: n.status,
					phase: n.phase,
					iPick: n.iPick,
					iCreated: n.iCreated,
					otherName: n.other?.name ?? 'Your friend',
					pickTitle: n.pick?.title
				});

	// The hero is the night that needs you, else the soonest one.
	const next = $derived(data.nights.find(yourMove) ?? data.nights[0] ?? null);
	const rest = $derived(data.nights.filter((n) => n !== next));
	const spot = $derived(data.spotlight);
	const bothLists = $derived(data.friends.filter((f) => f.shared.length));
</script>

<svelte:head><title>Remote Rights</title></svelte:head>

{#snippet remoteHolder(name: string, avatar: string | null | undefined, me: boolean)}
	<div class="flex items-center gap-2">
		<span class="relative">
			<Avatar {avatar} {name} size="size-10" />
			<img
				src="/art/remote.webp"
				alt=""
				class="float absolute -right-2 -bottom-2 h-7 w-auto drop-shadow-[0_0_8px_rgb(52_211_195/.7)]"
			/>
		</span>
		<p class="ml-2 text-sm text-paper">
			<span class="font-semibold">{me ? 'You hold' : `${name} holds`}</span>
			<span class="text-paper-dim">the remote</span>
		</p>
	</div>
{/snippet}

{#if next}
	{@const art = next.pick?.backdropPath ?? next.pick?.posterPath}
	<section class="relative overflow-hidden" aria-label="Your next movie night">
		{#if art}
			<img
				src={next.pick?.backdropPath ? tmdbImage(art, 'w1280') : tmdbImage(art, 'w500')}
				alt=""
				class={[
					'painterly absolute inset-0 h-full w-full object-cover',
					!next.pick?.backdropPath && 'scale-125 blur-xl'
				]}
			/>
		{:else}
			<img
				src="/art/lounge-backdrop.webp"
				alt=""
				class="absolute inset-0 h-full w-full object-cover opacity-70"
			/>
		{/if}
		<div class="paint-texture absolute inset-0 opacity-40 mix-blend-overlay"></div>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-ink-950/10"></div>
		<div
			class="absolute -top-24 -right-24 size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(52_211_195/.22),transparent_65%)]"
		></div>

		<div class="rise relative flex min-h-[440px] flex-col justify-end px-4 pt-20 pb-8 sm:px-8">
			{#if next.pick}
				<div
					class="mb-5 w-28 rounded-lg p-1 shadow-[0_24px_50px_-12px_rgb(0_0_0/.9)] brass sm:w-36"
				>
					<img
						src={tmdbImage(next.pick.posterPath, 'w342')}
						alt=""
						class="painterly aspect-[2/3] w-full rounded-md object-cover"
					/>
				</div>
			{/if}
			<p class="font-hand text-hex-300">
				{nightWhen(next)}{next.genre ? ` · ${next.genre}` : ''} · with {next.other?.name ??
					'a former friend'}
			</p>
			<h1 class="mt-1 font-display text-3xl leading-tight font-black text-paper sm:text-5xl">
				{next.pick ? next.pick.title : line(next)}
			</h1>
			{#if next.pick}
				<p class="mt-1 text-paper-dim">
					{next.past ? 'Did you watch it?' : next.undated ? 'Up next' : 'Tonight’s pick'}
				</p>
			{:else}
				<div class="mt-5">
					{@render remoteHolder(
						next.iPick ? 'You' : (next.other?.name ?? 'Your friend'),
						next.iPick ? data.me.avatar : next.other?.avatar,
						next.iPick
					)}
				</div>
			{/if}
			<a
				href="/nights/{next.id}"
				class={['mt-6 btn self-start px-6 py-3 text-base', yourMove(next) && 'pulse-ring']}
			>
				{next.status === 'invited' && !next.iCreated
					? 'See the invite'
					: yourMove(next)
						? 'Your move'
						: 'Open the night'}
			</a>
		</div>
	</section>
{:else if spot}
	{@const m = spot.movie}
	<section class="relative overflow-hidden" aria-label="Featured">
		<img
			src={m.backdropPath ? tmdbImage(m.backdropPath, 'w1280') : tmdbImage(m.posterPath, 'w500')}
			alt=""
			class={[
				'painterly absolute inset-0 h-full w-full object-cover',
				!m.backdropPath && 'scale-125 blur-xl'
			]}
		/>
		<div class="paint-texture absolute inset-0 opacity-40 mix-blend-overlay"></div>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-ink-950/10"></div>
		<div
			class="absolute -top-24 -right-24 size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(217_65_47/.3),transparent_65%)]"
		></div>
		<div class="rise relative flex min-h-[460px] flex-col justify-end px-4 pt-20 pb-8 sm:px-8">
			<div class="mb-5 w-32 rounded-lg p-1 shadow-[0_24px_50px_-12px_rgb(0_0_0/.9)] brass sm:w-40">
				<img
					src={tmdbImage(m.posterPath, 'w342')}
					alt=""
					class="painterly aspect-[2/3] w-full rounded-md object-cover"
				/>
			</div>
			<p class="flex items-center gap-2 font-hand text-hex-300">
				<Avatar avatar={data.me.avatar} name={data.me.name} size="size-6" />
				<Avatar avatar={spot.friend.avatar} name={spot.friend.name} size="size-6" class="-ml-3" />
				You and {spot.friend.name} both want to see
			</p>
			<h1 class="mt-1 font-display text-3xl leading-tight font-black text-paper sm:text-5xl">
				{m.title}
			</h1>
			<p class="mt-2 text-sm text-paper-dim">
				{[m.year, runtimeLabel(m.runtime), m.genres.slice(0, 2).join(', ')]
					.filter(Boolean)
					.join(' · ')}
				{#if m.rating}· <span class="text-brass-200">★ {m.rating.toFixed(1)}</span>{/if}
			</p>
			{#if m.tagline}<p class="mt-2 text-paper/90 italic">“{m.tagline}”</p>{/if}
			<div class="mt-6 flex flex-wrap gap-3">
				<a href="/nights/new?friend={spot.friend.id}" class="btn px-6 py-3 text-base">
					Plan a night with {spot.friend.name}
				</a>
				<a href="/movie/{m.id}" class="btn-ghost px-5 py-3 text-base">Details</a>
			</div>
		</div>
	</section>
{:else}
	<section class="relative overflow-hidden" aria-label="Get started">
		<img
			src="/art/empty-couch.webp"
			alt=""
			class="absolute inset-0 h-full w-full object-cover object-[70%_center]"
		/>
		<div class="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/30"></div>
		<div class="rise relative flex min-h-[460px] flex-col justify-end px-4 pt-20 pb-8 sm:px-8">
			<p class="font-hand text-hex-300">Hi {data.me.name}</p>
			<h1 class="mt-1 font-display text-3xl leading-tight font-black text-paper sm:text-5xl">
				The couch is empty.
			</h1>
			<p class="mt-2 max-w-md text-paper-dim">
				{data.hasFriends
					? 'Plan a movie night and decide who holds the remote.'
					: 'Movie nights are for two. Invite someone to share the couch.'}
			</p>
			<a
				href={data.hasFriends ? '/nights/new' : '/friends'}
				class="mt-6 btn self-start px-6 py-3 text-base"
			>
				{data.hasFriends ? 'Plan a movie night' : 'Invite a friend'}
			</a>
		</div>
	</section>
{/if}

{#if rest.length}
	<section class="px-4 pt-6 sm:px-8">
		<h2 class="mb-3 heading text-lg">More nights</h2>
		<ul class="grid gap-3 sm:grid-cols-2">
			{#each rest as n (n.id)}
				<li>
					<a
						href="/nights/{n.id}"
						class={[
							'flex items-center gap-3 panel p-3 transition hover:-translate-y-0.5',
							yourMove(n) && 'ring-2 ring-ember-400/70'
						]}
					>
						{#if n.pick}
							<img
								src={tmdbImage(n.pick.posterPath, 'w92')}
								alt=""
								class="painterly h-16 w-11 rounded object-cover ring-1 ring-brass-400/60"
							/>
						{:else}
							<Avatar avatar={n.other?.avatar} name={n.other?.name} size="size-11" />
						{/if}
						<div class="min-w-0 flex-1">
							<p class="text-xs font-semibold tracking-wide text-brass-200 uppercase">
								{nightWhen(n)}{n.genre ? ` · ${n.genre}` : ''} · with {n.other?.name ??
									'a former friend'}
							</p>
							<p class={['truncate', yourMove(n) ? 'font-semibold text-paper' : 'text-paper-dim']}>
								{line(n)}
							</p>
						</div>
						<span aria-hidden="true" class="text-brass-300">›</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<div class="pb-8">
	{#each bothLists as f (f.id)}
		<Row title="You & {f.name} both want">
			{#snippet action()}
				<a href="/nights/new?friend={f.id}" class="text-sm text-hex-300 hover:underline">
					Plan a night
				</a>
			{/snippet}
			{#each f.shared as m (m.id)}
				<PosterTile movie={m} href="/movie/{m.id}" />
			{/each}
		</Row>
	{/each}

	{#if data.mine.length}
		<Row title="Your watchlist">
			{#snippet action()}
				<a href="/watchlist" class="text-sm text-hex-300 hover:underline">All {data.mineCount}</a>
			{/snippet}
			{#each data.mine as m (m.id)}
				<PosterTile movie={m} href="/movie/{m.id}" />
			{/each}
		</Row>
	{:else}
		<div class="mx-4 mt-6 panel p-5 sm:mx-8">
			<h2 class="heading text-base">Your watchlist is empty</h2>
			<p class="mt-1 text-sm text-paper-dim">
				Add a few movies, or bring your IMDb watchlist over in one go.
			</p>
			<div class="mt-4 flex flex-wrap gap-2">
				<a href="/search" class="btn">Find movies</a>
				<a href="/watchlist/import" class="btn-ghost">Import from IMDb</a>
			</div>
		</div>
	{/if}

	{#each data.friends as f (f.id)}
		{#if f.watchlist.length}
			<Row title="{f.name}’s watchlist">
				{#snippet action()}
					<a href="/friends/{f.id}" class="text-sm text-hex-300 hover:underline">See all</a>
				{/snippet}
				{#each f.watchlist as m (m.id)}
					<PosterTile movie={m} href="/movie/{m.id}" />
				{/each}
			</Row>
		{/if}
	{/each}
</div>

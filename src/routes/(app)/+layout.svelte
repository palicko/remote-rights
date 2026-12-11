<script lang="ts">
	import { onMount } from 'svelte';
	import { goto, preloadData, refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import Avatar from '#lib/components/Avatar.svelte';
	import MovieSheet from '#lib/components/MovieSheet.svelte';
	import PushNudge from '#lib/components/PushNudge.svelte';

	let { data, children } = $props();

	const tabs = [
		{ href: '/', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
		{ href: '/watchlist', label: 'Watchlist', icon: 'M5 3h14v18l-7-4-7 4z' },
		{
			href: '/search',
			label: 'Browse',
			icon: 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15zM16 16l5 5'
		},
		{
			href: '/friends',
			label: 'Friends',
			icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6'
		},
		{ href: '/inbox', label: 'Inbox', icon: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4' }
	];
	const active = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);

	// Every movie link in the app opens as a sheet over the current page instead of leaving it.
	// New-tab clicks, the movie page itself and failed loads fall through to a normal navigation.
	let opening = false;
	async function openMovie(e: MouseEvent) {
		if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
			return;
		const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="/movie/"]');
		if (!a || a.target || page.route.id === '/(app)/movie/[id]') return;
		e.preventDefault();
		// One sheet at a time: a double click would otherwise push two history entries.
		if (opening || page.state.movie) return;
		opening = true;
		const href = a.getAttribute('href')!;
		const from = page.url.href;
		try {
			const result = await preloadData(href);
			// The user moved on while TMDB was slow; don't pop a sheet over the new page.
			if (page.url.href !== from) return;
			if (result.type === 'loaded' && result.status === 200) {
				await goto(href, {
					shallow: true,
					state: { movie: result.data as App.PageState['movie'] }
				});
			} else {
				await goto(href);
			}
		} catch {
			// Aborted by another navigation; nothing to undo.
		} finally {
			opening = false;
		}
	}

	onMount(() => {
		// Live updates: the server pings, we reload page data. Other changes land when the app regains focus.
		const events = new EventSource('/api/events');
		// refreshAll, not invalidateAll: it keeps page.state, so an open movie sheet survives a ping.
		events.onmessage = () => refreshAll();
		const onVisible = () => document.visibilityState === 'visible' && refreshAll();
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			events.close();
			document.removeEventListener('visibilitychange', onVisible);
		};
	});
</script>

<!-- Capture phase: runs before the SvelteKit router claims the click. -->
<svelte:document onclickcapture={openMovie} />

<div class="grain relative min-h-dvh pb-24 sm:pb-8">
	<header class="sticky top-0 z-30 bg-ink-950/85 backdrop-blur-md">
		<div class="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-8">
			<a
				href="/"
				class="mr-auto font-display text-lg font-black tracking-wide text-brass-300 sm:text-xl"
			>
				Remote Rights
			</a>
			<nav class="hidden items-center gap-1 sm:flex" aria-label="Main">
				{#each tabs as tab (tab.href)}
					<a
						href={tab.href}
						aria-current={active(tab.href) ? 'page' : undefined}
						class={[
							'relative rounded-md px-3 py-1.5 text-sm font-medium transition',
							active(tab.href) ? 'text-brass-200' : 'text-paper-dim hover:text-paper'
						]}
					>
						{tab.label}
						{#if tab.href === '/inbox' && data.unread}
							<span class="ml-1 rounded-full bg-ember-500 px-1.5 text-[10px] font-bold text-white">
								{data.unread}
							</span>
						{/if}
					</a>
				{/each}
			</nav>
			<a
				href="/settings"
				aria-label="Settings"
				class="rounded-full focus-visible:ring-2 focus-visible:ring-hex-400"
			>
				<Avatar avatar={data.me.avatar} name={data.me.name} size="size-8" />
			</a>
		</div>
		<div class="brass-line"></div>
	</header>

	<main class="mx-auto max-w-6xl">
		<!-- Settings has the full toggle; welcome comes first for new accounts. -->
		{#if page.url.pathname !== '/settings' && page.url.pathname !== '/welcome'}<PushNudge />{/if}
		{@render children()}
	</main>

	{#if page.state.movie}
		{#key page.state.movie.movie.id}<MovieSheet data={page.state.movie} />{/key}
	{/if}

	<nav
		class="fixed inset-x-0 bottom-0 z-30 border-t border-brass-400/30 bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
		aria-label="Main"
	>
		<ul class="grid grid-cols-5">
			{#each tabs as tab (tab.href)}
				<li>
					<a
						href={tab.href}
						aria-current={active(tab.href) ? 'page' : undefined}
						class={[
							'relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium',
							active(tab.href) ? 'text-brass-200' : 'text-paper-dim'
						]}
					>
						<svg
							viewBox="0 0 24 24"
							class="size-6"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d={tab.icon} />
						</svg>
						{tab.label}
						{#if tab.href === '/inbox' && data.unread}
							<span
								class="absolute top-1 left-1/2 ml-2 rounded-full bg-ember-500 px-1.5 text-[10px] font-bold text-white"
							>
								{data.unread}
							</span>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</div>

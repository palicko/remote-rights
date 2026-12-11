<script lang="ts">
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';

	let { data, form } = $props();
	let input = $state<HTMLInputElement>();
	let fileName = $state('');
	let dragging = $state(false);
	let busy = $state(false);
	const s = $derived(data.status);
	const ratings = $derived(s?.kind === 'ratings');

	// Poll while the background job runs; it lives in server memory, so there's no event to wait for.
	$effect(() => {
		if (!s?.running) return;
		const timer = setInterval(refreshAll, 2000);
		return () => clearInterval(timer);
	});

	function drop(e: DragEvent) {
		e.preventDefault();
		dragging = false;
		const file = e.dataTransfer?.files[0];
		if (!file || !input) return;
		const dt = new DataTransfer();
		dt.items.add(file);
		input.files = dt.files;
		fileName = file.name;
	}
</script>

<svelte:head><title>Import from IMDb · Remote Rights</title></svelte:head>

<div class="mx-auto max-w-2xl px-4 pt-6 sm:px-8">
	<a href="/watchlist" class="text-sm text-hex-300">← Watchlist</a>
	<h1 class="mt-2 heading text-2xl">Import from IMDb</h1>
	<p class="mt-1 text-sm text-paper-dim">
		Your watchlist fills your watchlist. Your ratings fill Watched, so a night can skip what you’ve
		both seen. Importing again later only adds what’s new.
	</p>

	<ol class="mt-6 space-y-3">
		{#each [['Open the list on IMDb', 'Sign in on imdb.com and open Your Watchlist (imdb.com/list/watchlist) or Your Ratings (imdb.com/list/ratings).'], ['Export it', 'Tap the ⋯ menu above the list and choose Export. IMDb prepares a CSV file.'], ['Download the CSV', 'Open the Exports page (it opens by itself, or go to imdb.com/exports) and download the file when it’s ready.'], ['Drop it below', 'We can tell a watchlist from ratings by ourselves. Movies and TV movies only: series and episodes are skipped, and your scores aren’t kept.']] as [title, body], i (title)}
			<li class="flex gap-3 panel p-4">
				<span
					class="grid size-8 shrink-0 place-items-center rounded-full bg-ember-500 font-display font-bold"
				>
					{i + 1}
				</span>
				<div>
					<h2 class="font-semibold text-brass-200">{title}</h2>
					<p class="text-sm text-paper-dim">{body}</p>
				</div>
			</li>
		{/each}
	</ol>

	{#if s?.running}
		<div class="mt-6 panel p-5" role="status">
			<h2 class="heading">
				Importing {s.kind === 'ratings' ? 'ratings' : 'watchlist'}… {s.done} of {s.total}
			</h2>
			<div class="mt-3 h-2 overflow-hidden rounded-full bg-ink-800">
				<div
					class="h-full bg-hex-400 transition-all"
					style:width="{s.total ? (s.done / s.total) * 100 : 100}%"
				></div>
			</div>
			<p class="mt-2 text-xs text-paper-dim">You can leave this page; it keeps going.</p>
		</div>
	{:else}
		<form
			method="POST"
			enctype="multipart/form-data"
			class="mt-6"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update();
					busy = false;
					fileName = '';
				};
			}}
		>
			<label
				class={[
					'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-10 text-center transition',
					dragging
						? 'border-hex-300 bg-hex-500/10'
						: 'border-brass-400/50 bg-ink-900/60 hover:border-brass-300'
				]}
				ondragover={(e) => {
					e.preventDefault();
					dragging = true;
				}}
				ondragleave={() => (dragging = false)}
				ondrop={drop}
			>
				<img src="/art/graffiti-arrow.webp" alt="" class="w-28 rotate-90 mix-blend-screen" />
				<span class="mt-2 font-semibold">
					{fileName || 'Drop the CSV here, or tap to choose it'}
				</span>
				<span class="text-xs text-paper-dim">.csv, up to 2 MB</span>
				<input
					bind:this={input}
					name="file"
					type="file"
					accept=".csv,text/csv"
					class="sr-only"
					required
					onchange={(e) => (fileName = e.currentTarget.files?.[0]?.name ?? '')}
				/>
			</label>
			{#if form?.message}<p class="mt-2 text-sm text-ember-300" role="alert">{form.message}</p>{/if}
			<button class="mt-4 btn w-full" disabled={busy}>
				{busy ? 'Reading…' : 'Import'}
			</button>
		</form>

		{#if s}
			<section class="mt-6 panel p-5" aria-labelledby="summary">
				<h2 id="summary" class="heading">Last import</h2>
				<dl class="mt-3 grid grid-cols-2 gap-y-1 text-sm">
					<dt class="text-paper-dim">{ratings ? 'Added to Watched' : 'Added'}</dt>
					<dd data-count="added">{s.added}</dd>
					<dt class="text-paper-dim">{ratings ? 'Already in Watched' : 'Already there or seen'}</dt>
					<dd data-count="already">{s.already}</dd>
					{#if ratings}<dt class="text-paper-dim">Taken off your watchlist</dt>
						<dd data-count="leftWatchlist">{s.leftWatchlist}</dd>{/if}
					<dt class="text-paper-dim">Skipped (not movies)</dt>
					<dd data-count="skipped">{s.skipped}</dd>
					<dt class="text-paper-dim">Not found on TMDB</dt>
					<dd data-count="notFound">{s.notFound}</dd>
					{#if s.failed}<dt class="text-ember-300">Failed (import again to retry)</dt>
						<dd data-count="failed">{s.failed}</dd>{/if}
				</dl>
				{#if ratings}<a href="/history" class="mt-4 btn-ghost">See what you’ve watched</a>
				{:else}<a href="/watchlist" class="mt-4 btn-ghost">See your watchlist</a>{/if}
			</section>
		{/if}
	{/if}
</div>

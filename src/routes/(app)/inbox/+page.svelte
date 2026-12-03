<script lang="ts">
	import EmptyState from '#lib/components/EmptyState.svelte';
	let { data } = $props();

	const ago = (d: Date) => {
		const min = Math.round((Date.now() - d.getTime()) / 60_000);
		if (min < 1) return 'just now';
		if (min < 60) return `${min} min ago`;
		const h = Math.round(min / 60);
		if (h < 24) return `${h} h ago`;
		return d.toLocaleDateString('en-GB', {
			day: 'numeric',
			month: 'short',
			timeZone: 'Europe/Bratislava'
		});
	};
</script>

<svelte:head><title>Inbox · Remote Rights</title></svelte:head>

<div class="px-4 py-6 sm:px-8">
	<h1 class="heading text-2xl">Inbox</h1>
	{#if data.items.length === 0}
		<EmptyState art="empty-inbox" text="Nothing yet. Invites, picks and reminders show up here." />
	{:else}
		<ul class="mt-5 space-y-2">
			{#each data.items as item (item.id)}
				<li>
					<a
						href={item.url}
						class={[
							'flex items-start gap-3 panel p-4 transition hover:-translate-y-0.5',
							item.fresh && 'ring-1 ring-hex-400/60'
						]}
					>
						<span
							class={[
								'mt-1.5 size-2 shrink-0 rounded-full',
								item.fresh ? 'bg-hex-300 shadow-[0_0_8px_rgb(116_239_224/.8)]' : 'bg-ink-600'
							]}
							aria-hidden="true"
						></span>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-2">
								<span class="font-semibold text-brass-200">{item.title}</span>
								<span class="shrink-0 text-xs text-paper-dim">{ago(item.createdAt)}</span>
							</span>
							<span class="mt-0.5 block text-sm text-paper-dim">{item.body}</span>
						</span>
						{#if item.fresh}<span class="sr-only">New</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>

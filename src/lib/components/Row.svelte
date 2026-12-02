<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children, action }: { title: string; children: Snippet; action?: Snippet } =
		$props();
</script>

<section class="mt-6">
	<div class="mb-2 flex items-baseline justify-between px-4 sm:px-8">
		<h2 class="heading text-base sm:text-lg">{title}</h2>
		{@render action?.()}
	</div>
	<div class="flex snap-x [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-3 sm:px-8">
		{@render children()}
	</div>
</section>

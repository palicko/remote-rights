<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>Sign in · Remote Rights</title></svelte:head>

<div class="grain grid min-h-dvh place-items-center px-4">
	<div class="w-full max-w-sm panel p-6 text-center">
		<h1 class="heading text-2xl">Remote Rights</h1>
		<p class="mt-2 text-sm text-paper-dim">Tap to finish signing in on this device.</p>
		<a href={data.next} class="mt-5 btn w-full" data-sveltekit-reload>Sign in</a>
	</div>
</div>

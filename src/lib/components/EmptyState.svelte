<script lang="ts">
	let { art, text }: { art: string; text: string } = $props();
</script>

<div class="mt-6 flex flex-col items-center text-center">
	<!-- The vignettes are painted on black; the radial mask melts their edges into the page. -->
	<img
		src="/art/{art}.webp"
		alt=""
		class="w-56 [mask-image:radial-gradient(circle,black_45%,transparent_72%)] sm:w-64"
	/>
	<p class="-mt-4 max-w-xs text-sm text-paper-dim">{text}</p>
</div>

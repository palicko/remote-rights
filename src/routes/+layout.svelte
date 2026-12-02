<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<!-- Shared SVG filters. #painterly: soften, then flatten into broad color areas so photos sit with the painted art.
     Displacement and coarse posterize were tried: both read as noise/dithering at poster sizes. -->
<svg width="0" height="0" class="absolute" aria-hidden="true">
	<filter id="painterly" color-interpolation-filters="sRGB">
		<feGaussianBlur stdDeviation="0.45" result="soft" />
		<feComponentTransfer in="soft">
			<feFuncR type="discrete" tableValues="0 .08 .16 .25 .33 .41 .5 .58 .66 .75 .83 .91 1" />
			<feFuncG type="discrete" tableValues="0 .08 .16 .25 .33 .41 .5 .58 .66 .75 .83 .91 1" />
			<feFuncB type="discrete" tableValues="0 .08 .16 .25 .33 .41 .5 .58 .66 .75 .83 .91 1" />
		</feComponentTransfer>
	</filter>
</svg>

{@render children()}

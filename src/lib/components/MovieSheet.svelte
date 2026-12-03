<script lang="ts">
	import type { SubmitFunction } from '$app/forms';
	import { goto, preloadData, refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageData } from '../../routes/(app)/movie/[id]/$types';
	import MovieDetail from './MovieDetail.svelte';

	// Shallow-routed movie details (page.state.movie): the address bar shows /movie/[id], so Back
	// closes it and a reload or shared link lands on the full page. page.url stays the page underneath.
	let { data }: { data: PageData } = $props();

	let dialog: HTMLDialogElement;
	// Close on a backdrop tap only if the press started there too, not when a text selection ends on it.
	let pressedBackdrop = false;
	let message = $state<string | null>(null);

	$effect(() => {
		dialog.showModal();
	});

	// Esc, the close button and backdrop taps all end here; Back pops the shallow history entry.
	const close = () => {
		if (page.state.movie) history.back();
	};

	const submit: SubmitFunction = () => {
		message = null;
		return async ({ result }) => {
			if (result.type === 'failure') {
				message = (result.data?.message as string) ?? 'Something went wrong.';
				return;
			}
			if (result.type === 'error') {
				message = 'Something went wrong. Try again.';
				return;
			}
			if (result.type === 'redirect') {
				await goto(result.location);
				return;
			}
			// Refresh the page underneath (it may list this movie); that also drops the preload cache.
			await refreshAll();
			const fresh = await preloadData(`/movie/${data.movie.id}`);
			if (fresh.type === 'loaded' && fresh.status === 200 && page.state.movie) {
				await goto(`/movie/${data.movie.id}`, {
					shallow: true,
					replace: true,
					state: { movie: fresh.data as PageData }
				});
			}
		};
	};
</script>

<dialog
	bind:this={dialog}
	class="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-ink-950 text-paper shadow-[0_-20px_60px_rgb(0_0_0/.8)] ring-1 ring-brass-400/40 backdrop:bg-ink-950/75 backdrop:backdrop-blur-sm sm:m-auto sm:max-h-[88dvh] sm:max-w-4xl sm:rounded-2xl"
	aria-labelledby="sheet-title"
	onclose={close}
	onpointerdown={(e) => (pressedBackdrop = e.target === dialog)}
	onclick={(e) => pressedBackdrop && e.target === dialog && dialog.close()}
>
	<!-- Zero-height sticky row keeps the close button in reach without pushing the hero down. -->
	<div class="sticky top-0 z-10 flex h-0 justify-end">
		<button
			type="button"
			class="mt-3 mr-3 grid size-10 place-items-center rounded-full bg-ink-950/80 text-xl text-paper ring-1 ring-brass-400/50 backdrop-blur hover:text-brass-200"
			aria-label="Close"
			onclick={() => dialog.close()}
		>
			✕
		</button>
	</div>
	<MovieDetail {data} {message} {submit} titleId="sheet-title" />
</dialog>

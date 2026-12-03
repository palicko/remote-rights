<script lang="ts">
	import MovieDetail from '#lib/components/MovieDetail.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';

	let { data, form } = $props();
</script>

<svelte:head><title>{data.movie.title} · Remote Rights</title></svelte:head>

<MovieDetail {data} message={form?.message} />

<TmdbCredit />

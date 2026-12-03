<script lang="ts">
	import { AVATARS } from '#lib/avatars.ts';
	import Avatar from './Avatar.svelte';

	let { value = $bindable() }: { value: string } = $props();
	// A retired avatar id would leave no radio checked, and the form would then fail on save.
	if (!AVATARS.some((a) => a.id === value)) value = AVATARS[0].id;
</script>

<fieldset>
	<legend class="label">Avatar</legend>
	<div class="grid grid-cols-5 gap-3 sm:grid-cols-10">
		{#each AVATARS as a (a.id)}
			<label
				class={[
					'grid cursor-pointer place-items-center rounded-full p-0.5 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-hex-400',
					value === a.id
						? 'scale-110 shadow-[0_0_18px_rgb(52_211_195/.6)]'
						: 'opacity-70 hover:opacity-100'
				]}
			>
				<input
					type="radio"
					name="avatar"
					value={a.id}
					bind:group={value}
					class="sr-only"
					aria-label={a.id}
				/>
				<Avatar avatar={a.id} size="size-12" class={value === a.id ? 'ring-hex-300' : ''} />
			</label>
		{/each}
	</div>
</fieldset>

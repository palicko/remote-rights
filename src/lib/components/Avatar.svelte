<script lang="ts">
	import { avatarById } from '#lib/avatars.ts';

	interface Props {
		avatar: string | null | undefined;
		name?: string;
		size?: string;
		class?: string;
	}

	let { avatar, name = '', size = 'size-9', class: cls = '' }: Props = $props();
	const a = $derived(avatarById(avatar));
</script>

<span
	class={[
		'relative inline-block shrink-0 overflow-hidden rounded-full ring-2 ring-brass-400/70',
		size,
		cls
	]}
	style:background="radial-gradient(circle at 30% 25%, {a.tint}, #06080e 85%)"
	title={name}
>
	<img
		src={a.src}
		alt={name}
		class={[
			'h-full w-full',
			a.emblem ? 'scale-110 object-contain p-[12%] mix-blend-screen' : 'object-cover'
		]}
	/>
</span>

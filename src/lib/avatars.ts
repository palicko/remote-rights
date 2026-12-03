// Profile avatars: painted portraits of original characters (prompts in art/prompts.md).

export interface AvatarDef {
	id: string;
	src: string;
	/** Glow behind the portrait while it loads and around the selected one. */
	tint: string;
}

export const AVATARS: AvatarDef[] = [
	{ id: 'goggles', src: '/art/avatar-alex.webp', tint: '#d9412f' },
	{ id: 'braids', src: '/art/avatar-sam.webp', tint: '#12a99d' },
	{ id: 'vix', src: '/art/avatar-vix.webp', tint: '#a52a22' },
	{ id: 'ember', src: '/art/avatar-ember.webp', tint: '#d9412f' },
	{ id: 'moth', src: '/art/avatar-moth.webp', tint: '#e01f93' },
	{ id: 'sable', src: '/art/avatar-sable.webp', tint: '#9c6d27' },
	{ id: 'rook', src: '/art/avatar-rook.webp', tint: '#12a99d' },
	{ id: 'tinker', src: '/art/avatar-tinker.webp', tint: '#9c6d27' },
	{ id: 'sprocket', src: '/art/avatar-sprocket.webp', tint: '#12a99d' },
	{ id: 'bard', src: '/art/avatar-bard.webp', tint: '#e01f93' }
];

export const avatarById = (id: string | null | undefined) =>
	AVATARS.find((a) => a.id === id) ?? AVATARS[0];

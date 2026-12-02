// Profile avatars: two painted portraits plus graffiti emblems on tinted paint.
// shortcut: 9 avatars instead of the spec's ~12; add painted ones when image generation is back.

export interface AvatarDef {
	id: string;
	src: string;
	/** Emblems are graffiti sprites drawn on black, layered over a tint with mix-blend-mode: screen. */
	emblem: boolean;
	tint: string;
}

export const AVATARS: AvatarDef[] = [
	{ id: 'goggles', src: '/art/avatar-alex.webp', emblem: false, tint: '#d9412f' },
	{ id: 'braids', src: '/art/avatar-sam.webp', emblem: false, tint: '#12a99d' },
	{ id: 'star', src: '/art/graffiti-star.webp', emblem: true, tint: '#a52a22' },
	{ id: 'crown', src: '/art/graffiti-crown.webp', emblem: true, tint: '#9c6d27' },
	{ id: 'heart', src: '/art/graffiti-heart.webp', emblem: true, tint: '#2c3750' },
	{ id: 'smiley', src: '/art/graffiti-smiley.webp', emblem: true, tint: '#12a99d' },
	{ id: 'sparkle', src: '/art/graffiti-sparkle.webp', emblem: true, tint: '#5a3c14' },
	{ id: 'circle', src: '/art/graffiti-circle.webp', emblem: true, tint: '#1e2739' },
	{ id: 'arrow', src: '/art/graffiti-arrow.webp', emblem: true, tint: '#e01f93' }
];

export const avatarById = (id: string | null | undefined) =>
	AVATARS.find((a) => a.id === id) ?? AVATARS[0];

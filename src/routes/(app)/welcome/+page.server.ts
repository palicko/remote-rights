import { saveProfile } from '#lib/server/profile.ts';

export const actions = {
	default: ({ locals, request }) => saveProfile(locals.user!.id, request)
};

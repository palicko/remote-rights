import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { AVATARS } from '#lib/avatars.ts';
import { db, schema } from './db/index.ts';
import { ping } from './bus.ts';
import { friendsOf } from './friends.ts';

/** Form action body for the name + avatar form (welcome and settings). */
export async function saveProfile(userId: string, request: Request) {
	const form = await request.formData();
	const name = String(form.get('name') ?? '').trim();
	const avatar = String(form.get('avatar') ?? '');
	if (!name || name.length > 40) return fail(400, { message: 'Pick a name up to 40 characters.' });
	if (!AVATARS.some((a) => a.id === avatar)) return fail(400, { message: 'Pick an avatar.' });
	db.update(schema.user).set({ name, avatar }).where(eq(schema.user.id, userId)).run();
	// Friends see the new name and avatar without a reload.
	ping(
		friendsOf(userId).map((f) => f.id),
		'profile'
	);
	return { saved: true };
}

import { db, schema } from '#lib/server/db/index.ts';

export const GET = () => {
	db.select({ id: schema.user.id }).from(schema.user).limit(1).get();
	return new Response('ok');
};

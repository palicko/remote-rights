import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { db, schema } from './db/index.ts';

const { friendship, invite, user } = schema;

export const INVITE_DAYS = 7;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
/** Friendship rows store the pair sorted, so (a, b) and (b, a) hit the same row. */
const pair = (a: string, b: string) => (a < b ? { userA: a, userB: b } : { userA: b, userB: a });

export function areFriends(a: string, b: string): boolean {
	const p = pair(a, b);
	return !!db
		.select()
		.from(friendship)
		.where(and(eq(friendship.userA, p.userA), eq(friendship.userB, p.userB)))
		.get();
}

export function friendsOf(userId: string) {
	const rows = db
		.select()
		.from(friendship)
		.where(or(eq(friendship.userA, userId), eq(friendship.userB, userId)))
		.all();
	const ids = rows.map((r) => (r.userA === userId ? r.userB : r.userA));
	if (!ids.length) return [];
	return db.query.user
		.findMany({
			where: (u, { inArray }) => inArray(u.id, ids),
			columns: { id: true, name: true, avatar: true }
		})
		.sync()
		.sort((a, b) => a.name.localeCompare(b.name));
}

export function linkFriends(a: string, b: string) {
	if (a === b) return;
	db.insert(friendship).values(pair(a, b)).onConflictDoNothing().run();
}

export function unlinkFriends(a: string, b: string) {
	const p = pair(a, b);
	db.delete(friendship)
		.where(and(eq(friendship.userA, p.userA), eq(friendship.userB, p.userB)))
		.run();
}

/** Returns the raw token; only its hash is stored. */
export function createInvite(createdBy: string): string {
	const token = randomBytes(24).toString('base64url');
	db.insert(invite)
		.values({
			tokenHash: hash(token),
			createdBy,
			expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000)
		})
		.run();
	return token;
}

/** The open (unused, unexpired) invite for `token`, with the inviter. */
export function findInvite(token: string) {
	const row = db
		.select({ invite, inviter: { id: user.id, name: user.name, avatar: user.avatar } })
		.from(invite)
		.innerJoin(user, eq(user.id, invite.createdBy))
		.where(
			and(
				eq(invite.tokenHash, hash(token)),
				isNull(invite.usedAt),
				gt(invite.expiresAt, new Date())
			)
		)
		.get();
	return row ?? null;
}

/** Uses the invite and links the two users. Returns the inviter, or null if the invite is gone. */
export function claimInvite(token: string, userId: string) {
	return db.transaction((tx) => {
		const found = findInvite(token);
		if (!found || found.inviter.id === userId) return null;
		// The usedAt check in the WHERE makes a double claim lose cleanly.
		const res = tx
			.update(invite)
			.set({ usedAt: new Date(), usedBy: userId })
			.where(and(eq(invite.id, found.invite.id), isNull(invite.usedAt)))
			.run();
		if (res.changes !== 1) return null;
		tx.insert(friendship).values(pair(userId, found.inviter.id)).onConflictDoNothing().run();
		return found.inviter;
	});
}

/** Reserves the invite's single sign-up for `email`. False when another email already holds it. */
export function reserveInviteSignup(inviteId: string, email: string): boolean {
	const res = db
		.update(invite)
		.set({ signupEmail: email })
		.where(
			and(eq(invite.id, inviteId), or(isNull(invite.signupEmail), eq(invite.signupEmail, email)))
		)
		.run();
	return res.changes === 1;
}

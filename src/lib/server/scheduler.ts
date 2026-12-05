import { and, eq, isNull } from 'drizzle-orm';
import { reminderAt } from '#lib/game/schedule.ts';
import { db, schema } from './db/index.ts';
import { expireStale, membersOf } from './nights.ts';
import { notify } from './notify.ts';

const { night } = schema;

/** Expires stale invites and sends the 10:00 "did you watch it?" reminder. */
export function tick(now = new Date()) {
	expireStale(now);
	const due = db
		.select()
		.from(night)
		// Undated nights have no day to remind about; they get marked watched whenever it happens.
		.where(
			and(eq(night.status, 'accepted'), isNull(night.reminderSentAt), eq(night.undated, false))
		)
		.all()
		// Without a pick there's nothing to mark watched; those nights only get cancelled.
		.filter((n) => n.round.pick && now >= reminderAt(n.startsAt));
	for (const n of due) {
		db.update(night).set({ reminderSentAt: now }).where(eq(night.id, n.id)).run();
		notify(membersOf(n.id), { type: 'mark_watched', nightId: n.id });
	}
}

let started = false;

// shortcut: in-process timer, fine for one app container; move to a job queue if we ever scale out.
export function startScheduler() {
	if (started) return;
	started = true;
	const run = () => {
		try {
			tick();
		} catch (e) {
			console.error('[scheduler]', e);
		}
	};
	run();
	setInterval(run, 5 * 60_000).unref();
}

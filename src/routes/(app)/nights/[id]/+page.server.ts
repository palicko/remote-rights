import { error, fail } from '@sveltejs/kit';
import { inArray } from 'drizzle-orm';
import { filtersFromParams } from '#lib/filters.ts';
import { hasStarted } from '#lib/game/schedule.ts';
import { db, schema } from '#lib/server/db/index.ts';
import * as nights from '#lib/server/nights.ts';
import type { MovieRow } from '#lib/server/tmdb/index.ts';

const card = (m: MovieRow & { favorite?: boolean }) => ({
	id: m.id,
	title: m.title,
	year: m.year,
	runtime: m.runtime,
	genres: m.genres,
	language: m.language,
	rating: m.rating,
	tagline: m.tagline,
	overview: m.overview,
	posterPath: m.posterPath,
	backdropPath: m.backdropPath,
	providers: m.providers,
	favorite: m.favorite ?? false
});

export const load = ({ params, locals }) => {
	const me = locals.user!.id;
	nights.expireStale();
	let found;
	try {
		found = nights.nightFor(params.id, me);
	} catch (e) {
		if (e instanceof nights.NightError) error(404, e.message);
		throw e;
	}
	const { night: n, members, other } = found;
	const people = db
		.select({ id: schema.user.id, name: schema.user.name, avatar: schema.user.avatar })
		.from(schema.user)
		.where(inArray(schema.user.id, members))
		.all();
	const r = n.round;
	const table = Object.fromEntries(
		Object.entries(nights.moviesById([...r.hand, r.jokered, r.pick])).map(([k, m]) => [k, card(m)])
	);

	// Only the picker, while dealing or replacing, needs their whole watchlist.
	const dealing =
		n.status === 'accepted' &&
		n.pickerId === me &&
		(r.phase === 'dealing' || r.phase === 'replacing');
	let rows = null;
	if (dealing) {
		const { watchlist, locked, friendSeen } = nights.poolFor(n, me, other);
		rows = {
			watchlist: watchlist.map(card),
			locked: [...locked],
			friendSeen: watchlist.filter((m) => friendSeen.has(m.id)).map((m) => m.id)
		};
	}

	return {
		night: {
			id: n.id,
			status: n.status,
			startsAt: n.startsAt,
			hasTime: n.hasTime,
			undated: n.undated,
			genre: n.genre,
			mode: n.mode,
			round: r,
			pickerId: n.pickerId,
			createdBy: n.createdBy
		},
		people,
		otherId: other,
		table,
		rows,
		pickerNote: nights.pickerNote(n),
		started: hasStarted(n.startsAt, new Date())
	};
};

/** Runs a night move; refused moves come back as a form error instead of a 500. */
function run(fn: () => void) {
	try {
		fn();
	} catch (e) {
		if (e instanceof nights.NightError) return fail(e.status, { message: e.message });
		throw e;
	}
}

const num = (v: FormDataEntryValue | null) => (v === null || v === '' ? null : Number(v));

export const actions = {
	accept: ({ params, locals }) => run(() => nights.respond(params.id, locals.user!.id, true)),
	decline: ({ params, locals }) => run(() => nights.respond(params.id, locals.user!.id, false)),
	cancel: ({ params, locals }) => run(() => nights.cancelNight(params.id, locals.user!.id)),
	watched: ({ params, locals }) => run(() => nights.markWatched(params.id, locals.user!.id)),
	picker: async ({ params, locals, request }) => {
		const f = await request.formData();
		return run(() => nights.changePicker(params.id, locals.user!.id, String(f.get('picker'))));
	},
	deal: async ({ params, locals, request }) => {
		const f = await request.formData();
		const movies = f.getAll('movie').map(Number);
		return run(() => nights.deal(params.id, locals.user!.id, { mode: 'hand', movies }));
	},
	shuffle: async ({ params, locals, request }) => {
		const f = await request.formData();
		const filters = filtersFromParams(new URLSearchParams([...f].map(([k, v]) => [k, String(v)])));
		return run(() => nights.deal(params.id, locals.user!.id, { mode: 'random', filters }));
	},
	replace: async ({ params, locals, request }) => {
		const f = await request.formData();
		return run(() => nights.replace(params.id, locals.user!.id, num(f.get('movie'))));
	},
	veto: async ({ params, locals, request }) => {
		const f = await request.formData();
		return run(() => nights.veto(params.id, locals.user!.id, Number(f.get('movie'))));
	},
	pick: async ({ params, locals, request }) => {
		const f = await request.formData();
		return run(() => nights.pick(params.id, locals.user!.id, Number(f.get('movie'))));
	}
};

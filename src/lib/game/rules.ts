// Pure rules for one movie night round. No I/O, so the server and the UI can both run it.

export type MovieId = string;
export type DealMode = 'hand' | 'random';
export type Phase = 'dealing' | 'choosing' | 'replacing' | 'picked';

export interface Round {
	phase: Phase;
	hand: MovieId[];
	jokerUsed: boolean;
	/** The movie the Joker was laid on. It's out for tonight only. */
	jokered: MovieId | null;
	pick: MovieId | null;
}

export type Action =
	| { type: 'deal'; movies: MovieId[] }
	| { type: 'joker'; movie: MovieId }
	| { type: 'replace'; movie: MovieId }
	| { type: 'pick'; movie: MovieId };

export const HAND_SIZE = 3;
export const FAVORITE_WEIGHT = 3;

export class RuleError extends Error {}

function check(ok: boolean, message: string): asserts ok {
	if (!ok) throw new RuleError(message);
}

export const newRound = (): Round => ({
	phase: 'dealing',
	hand: [],
	jokerUsed: false,
	jokered: null,
	pick: null
});

export function play(round: Round, action: Action): Round {
	switch (action.type) {
		case 'deal': {
			check(round.phase === 'dealing', 'The movies are already dealt.');
			const unique = new Set(action.movies);
			check(
				action.movies.length === HAND_SIZE && unique.size === HAND_SIZE,
				`Deal exactly ${HAND_SIZE} different movies.`
			);
			return { ...round, phase: 'choosing', hand: [...action.movies] };
		}
		case 'joker': {
			check(round.phase === 'choosing', 'The Joker can only be played on dealt movies.');
			check(!round.jokerUsed, 'The Joker is already used tonight.');
			check(round.hand.includes(action.movie), 'That movie is not on the table.');
			return { ...round, phase: 'replacing', jokerUsed: true, jokered: action.movie };
		}
		case 'replace': {
			check(round.phase === 'replacing', 'Nothing to replace.');
			check(action.movie !== round.jokered, 'The Jokered movie is out for tonight.');
			check(!round.hand.includes(action.movie), 'That movie is already on the table.');
			// Keep the slot so the other cards don't jump around.
			const hand = round.hand.map((m) => (m === round.jokered ? action.movie : m));
			return { ...round, phase: 'choosing', hand };
		}
		case 'pick': {
			check(round.phase === 'choosing', 'You can only pick from dealt movies.');
			check(round.hand.includes(action.movie), 'That movie is not on the table.');
			return { ...round, phase: 'picked', pick: action.movie };
		}
	}
}

/** Movies that can still be dealt tonight: not on the table and not Jokered. */
export function dealable<T extends { id: MovieId }>(round: Round, watchlist: T[]): T[] {
	return watchlist.filter((m) => !round.hand.includes(m.id) && m.id !== round.jokered);
}

const weight = (m: { favorite: boolean }) => (m.favorite ? FAVORITE_WEIGHT : 1);

/** Weighted draw without replacement; favorites are FAVORITE_WEIGHT times as likely. */
export function draw<T extends { favorite: boolean }>(
	pool: T[],
	n: number,
	rng = Math.random
): T[] {
	const left = [...pool];
	const out: T[] = [];
	while (out.length < n && left.length > 0) {
		let r = rng() * left.reduce((sum, m) => sum + weight(m), 0);
		let i = left.findIndex((m) => (r -= weight(m)) < 0);
		if (i === -1) i = left.length - 1; // float rounding at the very top of the range
		out.push(...left.splice(i, 1));
	}
	return out;
}

import { movieActions } from '#lib/server/movie-actions.ts';
import { historyOf } from '#lib/server/watchlist.ts';

export const load = ({ locals }) => ({ history: historyOf(locals.user!.id) });

export const actions = { unseen: movieActions.unseen };

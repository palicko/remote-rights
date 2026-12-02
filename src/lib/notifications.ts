// Shared by the inbox (client) and Web Push (server) so both say the same thing.

import type { NotificationType } from '#lib/server/db/schema.ts';

export interface NotificationView {
	type: NotificationType;
	actorName: string | null;
	nightLabel: string | null;
	nightId: string | null;
	data: Record<string, string> | null;
}

export function describe(n: NotificationView): { title: string; body: string; url: string } {
	const who = n.actorName ?? 'Your friend';
	const when = n.nightLabel ? ` (${n.nightLabel})` : '';
	const movie = n.data?.movie ?? 'a movie';
	const url = n.nightId ? `/nights/${n.nightId}` : '/';
	switch (n.type) {
		case 'night_invite':
			return {
				title: 'Movie night invite',
				body:
					`${who} invited you to a movie night${when}.` +
					(n.data?.pickerNote ? ` ${n.data.pickerNote}` : ''),
				url
			};
		case 'night_accepted':
			return { title: 'Invite accepted', body: `${who} is in for movie night${when}.`, url };
		case 'night_declined':
			return { title: 'Invite declined', body: `${who} can't make movie night${when}.`, url };
		case 'night_cancelled':
			return { title: 'Movie night cancelled', body: `${who} cancelled movie night${when}.`, url };
		case 'picker_changed':
			return {
				title: 'Picker changed',
				body: `${who} changed the picker${when}: ${n.data?.picker ?? 'someone else'} picks now.`,
				url
			};
		case 'your_turn':
			return { title: 'Your turn to pick', body: `Deal three movies for movie night${when}.`, url };
		case 'dealt':
			return {
				title: 'Three movies are in',
				body: `${who} dealt three movies${when}. Pick one or veto.`,
				url
			};
		case 'joker':
			return { title: 'Veto!', body: `${who} vetoed ${movie}${when}. Deal a replacement.`, url };
		case 'replaced':
			return {
				title: 'Replacement dealt',
				body: `${who} replaced the vetoed movie${when}. Time to pick.`,
				url
			};
		case 'picked':
			return { title: 'Tonight’s pick', body: `${who} picked ${movie}${when}.`, url };
		case 'mark_watched':
			return {
				title: 'Did you watch it?',
				body: `Mark movie night${when} as watched or cancelled.`,
				url
			};
		case 'friend_joined':
			return {
				title: 'New friend',
				body: `${who} accepted your invite. You can plan movie nights now.`,
				url: '/friends'
			};
	}
}

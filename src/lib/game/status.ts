import type { Phase } from './rules.ts';

/** One line for a night card: whose move it is, from the viewer's seat. */
export function nightLine(n: {
	status: string;
	phase: Phase;
	iPick: boolean;
	iCreated: boolean;
	otherName: string;
	pickTitle?: string | null;
}): string {
	const them = n.otherName;
	if (n.status === 'invited')
		return n.iCreated ? `Waiting for ${them} to accept` : `${them} invited you`;
	switch (n.phase) {
		case 'dealing':
			return n.iPick ? 'Your turn to deal' : `${them} is picking`;
		case 'choosing':
			return n.iPick ? `Waiting for ${them} to choose` : 'Pick one of three';
		case 'replacing':
			return n.iPick ? 'Replace the vetoed movie' : `${them} is finding a replacement`;
		case 'picked':
			return `Tonight: ${n.pickTitle ?? 'picked'}`;
	}
}

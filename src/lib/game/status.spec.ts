import { describe, expect, it } from 'vitest';
import { nightLine } from './status.ts';

const base = { status: 'accepted', iPick: true, iCreated: true, otherName: 'Jana' } as const;

describe('nightLine', () => {
	it('speaks from the viewer’s seat', () => {
		expect(nightLine({ ...base, status: 'invited', phase: 'dealing' })).toBe(
			'Waiting for Jana to accept'
		);
		expect(nightLine({ ...base, phase: 'dealing' })).toBe('Your turn to deal');
		expect(nightLine({ ...base, iPick: false, phase: 'choosing' })).toBe('Pick one of three');
		expect(nightLine({ ...base, phase: 'picked', pickTitle: 'Her' })).toBe('Tonight: Her');
	});
});

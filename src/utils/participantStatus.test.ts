import { describe, expect, it } from 'vitest';
import {
	activeParticipants,
	isActiveParticipant,
	isCancelledParticipant,
	isParticipantPaid,
} from './participantStatus';

describe('participantStatus', () => {
	it('treats missing status as active', () => {
		expect(isActiveParticipant({})).toBe(true);
		expect(isCancelledParticipant({})).toBe(false);
	});

	it('detects cancelled status', () => {
		expect(isActiveParticipant({ status: 'cancelled' })).toBe(false);
		expect(isCancelledParticipant({ status: 'cancelled' })).toBe(true);
	});

	it('filters active participants', () => {
		expect(
			activeParticipants([
				{ id: 'a', status: undefined },
				{ id: 'b', status: 'cancelled' },
				{ id: 'c' },
			]).map((p) => p.id)
		).toEqual(['a', 'c']);
	});

	it('paid is only true when paid flag is set', () => {
		expect(isParticipantPaid({ paid: true })).toBe(true);
		expect(isParticipantPaid({ paid: false })).toBe(false);
		expect(isParticipantPaid({})).toBe(false);
		expect(isParticipantPaid(undefined)).toBe(false);
	});
});

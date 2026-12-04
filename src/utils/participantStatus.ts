import { CONTACT_EMAIL, CONTACT_MAILTO } from '@constants/contact';
import type { Participant } from '@/types/course';

/** Active enrollments occupy a seat; cancelled do not. */
export const isActiveParticipant = (
	participant: Pick<Participant, 'status'>
): boolean => participant.status !== 'cancelled';

export const isCancelledParticipant = (
	participant: Pick<Participant, 'status'>
): boolean => participant.status === 'cancelled';

export const activeParticipants = <T extends Pick<Participant, 'status'>>(
	participants: T[] | null | undefined
): T[] => (participants ?? []).filter(isActiveParticipant);

/** Paid enrollment: `paid === true` (cash-on-site alone is not paid). */
export const isParticipantPaid = (
	participant: Pick<Participant, 'paid'> | null | undefined
): boolean => Boolean(participant?.paid);

/** Polish copy shown when a paid participant unenrolls (confirm + success). */
export const UNENROLL_PAYMENT_TRANSFER_TEXT =
	'Twoja wpłata nie przepada – możemy przenieść ją na inny termin szkolenia. Skontaktuj się z nami:';

export const UNENROLL_CONTACT_EMAIL = CONTACT_EMAIL;
export const UNENROLL_CONTACT_MAILTO = CONTACT_MAILTO;

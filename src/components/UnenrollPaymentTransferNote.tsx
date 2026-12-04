'use client';

import { Link, Typography } from '@ui';
import {
	UNENROLL_CONTACT_EMAIL,
	UNENROLL_CONTACT_MAILTO,
	UNENROLL_PAYMENT_TRANSFER_TEXT,
} from '@/utils/participantStatus';

type Props = {
	readonly sx?: Record<string, unknown>;
};

/** Paid-unenroll notice with mailto to zamowienia@. */
export const UnenrollPaymentTransferNote = ({ sx }: Props) => (
	<Typography component='p' sx={sx}>
		{UNENROLL_PAYMENT_TRANSFER_TEXT}{' '}
		<Link href={UNENROLL_CONTACT_MAILTO}>{UNENROLL_CONTACT_EMAIL}</Link>.
	</Typography>
);

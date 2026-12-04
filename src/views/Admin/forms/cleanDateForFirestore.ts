import type { CourseClass } from '@/types/course';

/** Strips undefined values from a CourseClass for Firestore writes. */
export const cleanDateForFirestore = (d: CourseClass): Record<string, unknown> => {
	const clean: Record<string, unknown> = {
		id: d.id,
		slotsMax: d.slotsMax,
		date: d.date,
		timeStart: d.timeStart,
		participants: (d.participants ?? []).map((p) => {
			const cp: Record<string, unknown> = {
				id: p.id,
				name: p.name,
				email: p.email,
			};
			if (p.phoneNumber) cp.phoneNumber = p.phoneNumber;
			if (p.status) cp.status = p.status;
			if (p.cancelledAt) cp.cancelledAt = p.cancelledAt;
			if (p.cancelledBy) cp.cancelledBy = p.cancelledBy;
			if (p.paid != null) cp.paid = p.paid;
			if (p.paysByCash != null) cp.paysByCash = p.paysByCash;
			if (p.customPrice != null) cp.customPrice = p.customPrice;
			if (p.customPriceNote) cp.customPriceNote = p.customPriceNote;
			if (p.customPriceUpdatedAt) cp.customPriceUpdatedAt = p.customPriceUpdatedAt;
			if (p.customPriceUpdatedBy) cp.customPriceUpdatedBy = p.customPriceUpdatedBy;
			if (p.priceSnapshot) cp.priceSnapshot = p.priceSnapshot;
			if (p.priceHistory?.length) cp.priceHistory = p.priceHistory;
			if (p.proforma) cp.proforma = p.proforma;
			if (p.proformaVersions?.length) cp.proformaVersions = p.proformaVersions;
			if (p.documentType) cp.documentType = p.documentType;
			if (p.invoiceNip) cp.invoiceNip = p.invoiceNip;
			if (p.invoiceCompanyName) cp.invoiceCompanyName = p.invoiceCompanyName;
			if (p.invoiceCompanyAddress) cp.invoiceCompanyAddress = p.invoiceCompanyAddress;
			if (p.fakturownia) cp.fakturownia = p.fakturownia;
			if (p.fiscalStatus) cp.fiscalStatus = p.fiscalStatus;
			if (p.fiscalPrintedAt) cp.fiscalPrintedAt = p.fiscalPrintedAt;
			if (p.fiscalError) cp.fiscalError = p.fiscalError;
			if (p.printAttempts != null) cp.printAttempts = p.printAttempts;
			if (p.receiptEmail) cp.receiptEmail = p.receiptEmail;
			return cp;
		}),
	};
	if (d.instructor) {
		const inst: Record<string, unknown> = {};
		if (d.instructor.id) inst.id = d.instructor.id;
		if (d.instructor.name) inst.name = d.instructor.name;
		if (d.instructor.slug) inst.slug = d.instructor.slug;
		if (d.instructor.bio) inst.bio = d.instructor.bio;
		if (d.instructor.email) inst.email = d.instructor.email;
		if (Object.keys(inst).length > 0) clean.instructor = inst;
	}
	if (d.place) {
		const pl: Record<string, unknown> = {};
		if (d.place.id) pl.id = d.place.id;
		if (d.place.name) pl.name = d.place.name;
		if (d.place.slug) pl.slug = d.place.slug;
		const maps = (d.place.googleMapsLink ?? d.place.link ?? '').trim();
		if (maps) {
			pl.googleMapsLink = maps;
			pl.link = maps;
		}
		if (Object.keys(pl).length > 0) clean.place = pl;
	}
	if (d.customPrice != null) clean.customPrice = d.customPrice;
	const subtitle = d.subtitle?.trim();
	if (subtitle) clean.subtitle = subtitle;
	if (d.canceled) clean.canceled = true;
	if (typeof d.minParticipants === 'number' && d.minParticipants >= 1) {
		clean.minParticipants = Math.floor(d.minParticipants);
	}
	const minDecisionBy = d.minDecisionBy?.trim();
	if (minDecisionBy) clean.minDecisionBy = minDecisionBy;
	if (d.runConfirmedDespiteMin === true) clean.runConfirmedDespiteMin = true;
	const waitlistNotifiedAt = d.waitlistNotifiedAt?.trim();
	if (waitlistNotifiedAt) clean.waitlistNotifiedAt = waitlistNotifiedAt;
	return clean;
};

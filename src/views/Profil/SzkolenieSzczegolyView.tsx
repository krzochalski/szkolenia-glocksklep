'use client';

import { Paths } from '@constants/paths';
import { useAuthUser } from '@hooks';
import { getMyCourseCompletions } from '@services/courseCompletions';
import { getCourseDescriptionBySlug } from '@services/courseDescriptions';
import { getCourseBySlug, unenrollFromCourse } from '@services/courses';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	Box,
	Button,
	CircularProgress,
	ConfirmDialog,
	ContentSwap,
	Divider,
	Link,
	MotionAlert,
	Stack,
	Typography,
} from '@ui';
import { ArrowBack, Block, CheckCircle } from '@ui/icons';
import NextLink from 'next/link';
import { useState } from 'react';
import { CourseDateMeta } from '@/components/CourseDateMeta';
import { PaymentDocumentInfo } from '@/components/PaymentDocumentInfo';
import { UnenrollPaymentTransferNote } from '@/components/UnenrollPaymentTransferNote';
import { salesDocumentLabel } from '@/utils/salesDocument';
import { CourseFacts } from '@/components/CourseFacts';
import { ListItem } from '@/components/CourseLayout/ListItem';
import { ModuleCard } from '@/components/CourseLayout/ModuleCard';
import { SectionLabel } from '@/components/CourseLayout/SectionLabel';
import {
	getUnenrollEligibility,
	unenrollBlockedMessage,
} from '@/utils/cancellationDeadline';
import { isFutureDate } from '@/utils/courseDates';
import { invalidateCourseQueries } from '@/utils/invalidateCourseQueries';
import { mapParticipantDescription } from '@/utils/mapParticipantDescription';
import {
	isCancelledParticipant,
	isParticipantPaid,
} from '@/utils/participantStatus';
import { fillPath } from '@/utils/paths';
import { effectiveEnrollmentNetto } from '@/utils/pricing';

type Props = {
	readonly slug: string;
	readonly dateId: string;
};

export const SzkolenieSzczegolyView = ({ slug, dateId }: Props) => {
	const user = useAuthUser();
	const queryClient = useQueryClient();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [unenrollSuccess, setUnenrollSuccess] = useState(false);
	const [unenrollWasPaid, setUnenrollWasPaid] = useState(false);

	const { data: course, isLoading } = useQuery({
		queryKey: ['course', slug],
		queryFn: () => getCourseBySlug(slug),
	});

	const { data: description } = useQuery({
		queryKey: ['courseDescription', slug],
		queryFn: () => getCourseDescriptionBySlug(slug),
	});

	const { data: completions = [] } = useQuery({
		queryKey: ['myCourseCompletions'],
		queryFn: getMyCourseCompletions,
		enabled: Boolean(user),
	});

	const date = course?.dates?.find((d) => d.id === dateId);
	const participant = date?.participants?.find((p) => p.id === user?.uid);
	const cancelled = participant ? isCancelledParticipant(participant) : false;
	const paid = isParticipantPaid(participant);
	const panel = description ? mapParticipantDescription(description) : null;
	const hasForWhomSection = Boolean(panel?.forWhom?.length || panel?.notExpect?.length);
	const hasOutcomes = Boolean(panel?.outcomes?.length);
	const hasBringSection = Boolean(panel?.bring?.length || panel?.dontBring?.length);
	const attendanceMarked = Boolean(course && completions.some((c) => c.courseId === course.id));
	const dateUpcoming = date != null && isFutureDate(date.date);
	const unenrollEligibility =
		date != null
			? getUnenrollEligibility({
					now: new Date(),
					date: date.date,
					timeStart: date.timeStart,
					attendanceMarked,
				})
			: { allowed: true as const };
	const canUnenroll =
		Boolean(participant) && !cancelled && dateUpcoming && unenrollEligibility.allowed;

	const unenroll = useMutation({
		mutationFn: async () => {
			if (!course || !user) throw new Error('Brak danych.');
			await unenrollFromCourse(course.id, dateId, user.uid);
		},
		onSuccess: async () => {
			setUnenrollWasPaid(paid);
			setUnenrollSuccess(true);
			setConfirmOpen(false);
			await invalidateCourseQueries(queryClient);
		},
	});
	const unenrollError =
		unenroll.error instanceof Error ? unenroll.error.message : unenroll.error ? String(unenroll.error) : '';

	const detailState = isLoading ? 'loading' : !course || !date ? 'notfound' : 'content';

	return (
		<ContentSwap state={detailState}>
			{isLoading ? (
				<Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
					<CircularProgress />
				</Box>
			) : !course || !date ? (
				<Typography>Nie znaleziono terminu.</Typography>
			) : (
				<Box>
					<Button
						component={NextLink}
						href={Paths.mojeShkolenia}
						startIcon={<ArrowBack />}
						variant='text'
						sx={{
							fontFamily: '"Space Mono", monospace',
							fontSize: '0.75rem',
							letterSpacing: '0.08em',
							textTransform: 'uppercase',
							px: 0,
							mb: 2,
						}}
					>
						Powrót do moich szkoleń
					</Button>

					<Typography variant='h5' component='h1' gutterBottom>
						{course.name}
					</Typography>
					<CourseDateMeta
						date={date.date}
						timeStart={date.timeStart}
						place={date.place}
						sx={{ mb: 1 }}
					/>
					{date.subtitle?.trim() ? (
						<Typography
							sx={{
								fontFamily: '"Space Mono", monospace',
								fontSize: '0.8125rem',
								fontWeight: 700,
								letterSpacing: '0.06em',
								textTransform: 'uppercase',
								color: 'primary.main',
								mb: 1,
							}}
						>
							{date.subtitle.trim()}
						</Typography>
					) : null}
					<Typography sx={{ mb: 1 }}>{course.description}</Typography>

					<CourseFacts
						meta={{
							price: effectiveEnrollmentNetto(course, date, participant),
							hours: course.hours,
							level: course.level,
							tags: course.tags,
							slotsMax: date.slotsMax,
							courseSlug: course.slug,
							individual: participant?.customPrice != null,
							listPrice: effectiveEnrollmentNetto(course, date),
						}}
					/>

					{panel?.modules?.length ? (
						<Box sx={{ mt: 4, mb: 4 }}>
							<SectionLabel>Program zajęć</SectionLabel>
							<Typography variant='h2' sx={{ fontSize: { xs: '1.25rem', md: '1.75rem' }, mb: 3 }}>
								Zakres merytoryczny
							</Typography>
							<Box
								sx={{
									display: 'grid',
									gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
									gap: '2px',
									bgcolor: 'ink.main',
									border: '2px solid',
									borderColor: 'ink.main',
								}}
							>
								{panel.modules.map((m) => (
									<ModuleCard key={m.title} {...m} />
								))}
							</Box>
						</Box>
					) : null}

					{hasForWhomSection ? (
						<>
							<Divider sx={{ my: 4 }} />
							<Box
								sx={{
									mb: 4,
									display: 'grid',
									gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
									gap: 4,
								}}
							>
								{panel?.forWhom?.length ? (
									<Box>
										<SectionLabel>Zajęcia dla</SectionLabel>
										<Typography
											variant='h2'
											sx={{ fontSize: { xs: '1.25rem', md: '1.5rem' }, mb: 2 }}
										>
											{panel.forWhomHeading || 'Kto powinien przyjść'}
										</Typography>
										<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
											{panel.forWhom.map((item) => (
												<ListItem
													key={item}
													icon={<CheckCircle sx={{ fontSize: 18 }} />}
													text={item}
													color='primary.main'
												/>
											))}
										</Box>
									</Box>
								) : null}
								{panel?.notExpect?.length ? (
									<Box>
										<SectionLabel>Czego nie będzie</SectionLabel>
										<Typography
											variant='h2'
											sx={{ fontSize: { xs: '1.25rem', md: '1.5rem' }, mb: 2 }}
										>
											{panel.notExpectHeading || 'Czego się nie spodziewaj'}
										</Typography>
										<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
											{panel.notExpect.map((item) => (
												<ListItem
													key={item}
													icon={<Block sx={{ fontSize: 18 }} />}
													text={item}
													color='error.main'
												/>
											))}
										</Box>
									</Box>
								) : null}
							</Box>
						</>
					) : null}

					{hasOutcomes ? (
						<>
							<Divider sx={{ my: 4 }} />
							<Box sx={{ mb: 4 }}>
								<SectionLabel>Efekty</SectionLabel>
								<Typography variant='h2' sx={{ fontSize: { xs: '1.25rem', md: '1.5rem' }, mb: 2 }}>
									{panel?.outcomesHeading || 'Co będziesz umiał'}
								</Typography>
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
									{panel?.outcomes?.map((item) => (
										<ListItem
											key={item}
											icon={<CheckCircle sx={{ fontSize: 18 }} />}
											text={item}
											color='primary.main'
										/>
									))}
								</Box>
							</Box>
						</>
					) : null}

					{hasBringSection ? (
						<>
							<Divider sx={{ my: 4 }} />
							<Box
								sx={{
									mb: 4,
									display: 'grid',
									gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
									gap: 4,
								}}
							>
								{panel?.bring?.length ? (
									<Box>
										<SectionLabel>Co zabrać</SectionLabel>
										<Typography
											variant='h2'
											sx={{ fontSize: { xs: '1.25rem', md: '1.5rem' }, mb: 2 }}
										>
											{panel.bringHeading || 'Wyposażenie'}
										</Typography>
										<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
											{panel.bring.map((item) => (
												<ListItem
													key={item}
													icon={<CheckCircle sx={{ fontSize: 16 }} />}
													text={item}
													color='primary.main'
												/>
											))}
										</Box>
									</Box>
								) : null}
								{panel?.dontBring?.length ? (
									<Box>
										<SectionLabel>Czego nie zabierać</SectionLabel>
										<Typography
											variant='h2'
											sx={{ fontSize: { xs: '1.25rem', md: '1.5rem' }, mb: 2 }}
										>
											{panel.dontBringHeading || 'Zostaw w domu'}
										</Typography>
										<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
											{panel.dontBring.map((item) => (
												<ListItem
													key={item}
													icon={<Block sx={{ fontSize: 16 }} />}
													text={item}
													color='error.main'
												/>
											))}
										</Box>
									</Box>
								) : null}
							</Box>
						</>
					) : null}

					<PaymentDocumentInfo
						documentType={participant?.documentType}
						sx={{ mt: 3, mb: 2 }}
					/>
					{participant?.documentType ? (
						<Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
							Dokument po opłaceniu: {salesDocumentLabel(participant.documentType)}
							{participant.invoiceCompanyName
								? ` · ${participant.invoiceCompanyName}${participant.invoiceNip ? ` (NIP ${participant.invoiceNip})` : ''}`
								: ''}
						</Typography>
					) : null}
					<Stack
						direction={{ xs: 'column', sm: 'row' }}
						spacing={2}
						sx={{ alignItems: { xs: 'stretch', sm: 'center' }, mt: 2, flexWrap: 'wrap' }}
					>
						<Typography>
							Status płatności: {participant?.paid ? 'Opłacone' : 'Nieopłacone'}
							{participant?.paysByCash ? ' (gotówka)' : ''}
						</Typography>
						<Button
							component={NextLink}
							href={fillPath(Paths.proforma, { slug, dateId })}
							variant='outlined'
							size='small'
							sx={{ minHeight: 44, alignSelf: { xs: 'stretch', sm: 'center' } }}
						>
							Proforma
						</Button>
						{participant?.fakturownia?.viewUrl ? (
							<Button
								component='a'
								href={participant.fakturownia.viewUrl}
								target='_blank'
								rel='noopener noreferrer'
								variant='outlined'
								size='small'
								sx={{ minHeight: 44, alignSelf: { xs: 'stretch', sm: 'center' } }}
							>
								Paragon
								{participant.fakturownia.number
									? ` (${participant.fakturownia.number})`
									: ''}
							</Button>
						) : null}
					</Stack>

					{participant ? (
						cancelled ? (
							<Stack spacing={1.5} sx={{ mt: 3, maxWidth: 520 }}>
								<MotionAlert show={unenrollSuccess} severity='success'>
									Wypisano Cię z tego terminu.
								</MotionAlert>
								<Typography sx={{ fontWeight: 600 }}>Wypisano</Typography>
								{(unenrollSuccess ? unenrollWasPaid : paid) ? (
									<UnenrollPaymentTransferNote />
								) : null}
							</Stack>
						) : canUnenroll ? (
							<>
								<Button
									sx={{ mt: 3 }}
									variant='outlined'
									color='error'
									disabled={unenroll.isPending}
									onClick={() => setConfirmOpen(true)}
								>
									Wypisz się
								</Button>
								<MotionAlert show={Boolean(unenrollError)} severity='error' sx={{ mt: 2 }}>
									{unenrollError}
								</MotionAlert>
								<ConfirmDialog
									open={confirmOpen}
									title='Potwierdź wypisanie'
									cancelLabel='Anuluj'
									confirmLabel='Wypisz się'
									loading={unenroll.isPending}
									onCancel={() => setConfirmOpen(false)}
									onConfirm={() => unenroll.mutate()}
								>
									<Stack spacing={1.5}>
										<Typography>
											{`Czy na pewno chcesz wypisać się z „${course.name}” (${date.date})?`}
										</Typography>
										{paid ? <UnenrollPaymentTransferNote /> : null}
									</Stack>
								</ConfirmDialog>
							</>
						) : (
							<Stack spacing={1} sx={{ mt: 3, maxWidth: 480 }}>
								<Typography color='text.secondary'>
									{!dateUpcoming
										? 'Wypis jest dostępny tylko dla nadchodzących terminów.'
										: !unenrollEligibility.allowed
											? unenrollBlockedMessage(unenrollEligibility.reason)
											: 'Wypis jest niedostępny dla tego terminu.'}
								</Typography>
								<Link component={NextLink} href={Paths.regulamin}>
									Regulamin — rezygnacja i zwroty
								</Link>
							</Stack>
						)
					) : (
						<Typography sx={{ mt: 2 }} color='text.secondary'>
							Nie jesteś zapisany na ten termin.
						</Typography>
					)}
				</Box>
			)}
		</ContentSwap>
	);
};

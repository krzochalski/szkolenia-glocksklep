'use client';

import { Paths } from '@constants/paths';
import { useAuthUser } from '@hooks';
import { getMyCourseCompletions } from '@services/courseCompletions';
import { getCourses, unenrollFromCourse } from '@services/courses';
import { fillPath } from '@/utils/paths';
import {
	Box,
	Button,
	Chip,
	CircularProgress,
	ConfirmDialog,
	ContentSwap,
	MotionAlert,
	Stack,
	Stagger,
	StaggerItem,
	Typography,
} from '@ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import NextLink from 'next/link';
import { useState } from 'react';
import { CourseDateRow } from '@/components/CourseDateRow';
import { PaymentDocumentInfo } from '@/components/PaymentDocumentInfo';
import { UnenrollPaymentTransferNote } from '@/components/UnenrollPaymentTransferNote';
import type { Course, CourseClass, Participant } from '@/types/course';
import {
	getUnenrollEligibility,
} from '@/utils/cancellationDeadline';
import { isFutureDate } from '@/utils/courseDates';
import { invalidateCourseQueries } from '@/utils/invalidateCourseQueries';
import {
	isCancelledParticipant,
	isParticipantPaid,
} from '@/utils/participantStatus';

type MineEntry = {
	course: Course;
	date: CourseClass;
	participant: Participant;
};

export const MojeSzkoleniaView = () => {
	const user = useAuthUser();
	const queryClient = useQueryClient();
	const [confirmTarget, setConfirmTarget] = useState<MineEntry | null>(null);
	const [successPaid, setSuccessPaid] = useState(false);
	const [showSuccess, setShowSuccess] = useState(false);

	const { data: courses = [], isLoading } = useQuery({
		queryKey: ['courses'],
		queryFn: getCourses,
		enabled: Boolean(user),
	});

	const { data: completions = [] } = useQuery({
		queryKey: ['myCourseCompletions'],
		queryFn: getMyCourseCompletions,
		enabled: Boolean(user),
	});

	const mine: MineEntry[] =
		user == null
			? []
			: courses.flatMap((course) =>
					(course.dates ?? []).flatMap((date) => {
						const participant = date.participants?.find((p) => p.id === user.uid);
						return participant ? [{ course, date, participant }] : [];
					})
				);

	const unenroll = useMutation({
		mutationFn: async (entry: MineEntry) => {
			await unenrollFromCourse(entry.course.id, entry.date.id, entry.participant.id);
		},
		onSuccess: async (_data, entry) => {
			setSuccessPaid(isParticipantPaid(entry.participant));
			setShowSuccess(true);
			setConfirmTarget(null);
			await invalidateCourseQueries(queryClient);
		},
	});
	const unenrollError =
		unenroll.error instanceof Error
			? unenroll.error.message
			: unenroll.error
				? String(unenroll.error)
				: '';

	const listState = isLoading ? 'loading' : mine.length === 0 ? 'empty' : 'content';

	return (
		<ContentSwap state={isLoading ? 'loading' : 'content'}>
			{isLoading ? (
				<Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
					<CircularProgress />
				</Box>
			) : (
				<Box>
					<Typography variant='h5' component='h1' gutterBottom>
						Moje szkolenia
					</Typography>
					<PaymentDocumentInfo sx={{ mb: 3 }} />
					<MotionAlert show={showSuccess} severity='success' sx={{ mb: 2 }}>
						<Stack spacing={1}>
							<Typography>Wypisano Cię z terminu.</Typography>
							{successPaid ? <UnenrollPaymentTransferNote /> : null}
						</Stack>
					</MotionAlert>
					<MotionAlert show={Boolean(unenrollError)} severity='error' sx={{ mb: 2 }}>
						{unenrollError}
					</MotionAlert>
					<ContentSwap state={listState}>
						{mine.length === 0 ? (
							<Typography color='text.secondary'>
								Nie jesteś zapisany na żadne szkolenie.
							</Typography>
						) : (
							<Stagger sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
								{mine.map((entry) => {
									const { course, date, participant } = entry;
									const cancelled = isCancelledParticipant(participant);
									const upcoming = isFutureDate(date.date);
									const attendanceMarked = completions.some(
										(c) => c.courseId === course.id
									);
									const eligibility = getUnenrollEligibility({
										now: new Date(),
										date: date.date,
										timeStart: date.timeStart,
										attendanceMarked,
									});
									const showUnenroll =
										!cancelled && upcoming && eligibility.allowed;

									return (
										<StaggerItem key={`${course.id}-${date.id}`}>
											<CourseDateRow
												course={course}
												date={date}
												showSlots={false}
												titleHref={fillPath(Paths.szkolenieSzczegoly, {
													slug: course.slug,
													dateId: date.id,
												})}
												action={
													<Stack
														direction={{ xs: 'column', sm: 'row' }}
														spacing={1}
														sx={{
															alignItems: { xs: 'stretch', sm: 'center' },
															flexWrap: 'wrap',
														}}
													>
														{cancelled ? (
															<Chip
																size='small'
																label='Wypisano'
																color='default'
																variant='outlined'
															/>
														) : (
															<Button
																component={NextLink}
																href={fillPath(Paths.proforma, {
																	slug: course.slug,
																	dateId: date.id,
																})}
																variant='outlined'
																size='small'
																sx={{
																	minHeight: 44,
																	alignSelf: { xs: 'stretch', sm: 'center' },
																}}
															>
																Proforma
															</Button>
														)}
														{showUnenroll ? (
															<Button
																variant='outlined'
																color='error'
																size='small'
																disabled={unenroll.isPending}
																sx={{
																	minHeight: 44,
																	alignSelf: { xs: 'stretch', sm: 'center' },
																}}
																onClick={() => setConfirmTarget(entry)}
															>
																Wypisz się
															</Button>
														) : null}
													</Stack>
												}
											/>
										</StaggerItem>
									);
								})}
							</Stagger>
						)}
					</ContentSwap>

					<ConfirmDialog
						open={Boolean(confirmTarget)}
						title='Potwierdź wypisanie'
						cancelLabel='Anuluj'
						confirmLabel='Wypisz się'
						loading={unenroll.isPending}
						onCancel={() => setConfirmTarget(null)}
						onConfirm={() => {
							if (confirmTarget) unenroll.mutate(confirmTarget);
						}}
					>
						{confirmTarget ? (
							<Stack spacing={1.5}>
								<Typography>
									{`Czy na pewno chcesz wypisać się z „${confirmTarget.course.name}” (${confirmTarget.date.date})?`}
								</Typography>
								{isParticipantPaid(confirmTarget.participant) ? (
									<UnenrollPaymentTransferNote />
								) : null}
							</Stack>
						) : null}
					</ConfirmDialog>
				</Box>
			)}
		</ContentSwap>
	);
};

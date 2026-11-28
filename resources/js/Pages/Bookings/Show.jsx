import { Field, PageTitle, StatusBadge } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';

export default function Show({ booking, admin = false }) {
    const review = useForm({ reason: '' });
    const future = new Date(booking.starts_at) > new Date();
    const post = (action) =>
        review.post(route('admin.bookings.' + action, booking.id));

    return (
        <AuthenticatedLayout>
            <Head title={booking.reference} />
            <PageTitle
                eyebrow={booking.reference}
                title={booking.event_name}
                text={`${booking.room.name} • Gedung ${booking.room.building.name}`}
                action={
                    <StatusBadge
                        status={booking.display_status || booking.status}
                    />
                }
            />

            <div className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
                <section className="glass p-6">
                    <h2 className="text-xl font-medium">Rincian pengajuan</h2>
                    <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                        {[
                            [
                                'Jadwal',
                                new Date(booking.starts_at).toLocaleString(
                                    'id-ID',
                                    {
                                        dateStyle: 'full',
                                        timeStyle: 'short',
                                        timeZone: 'Asia/Jakarta',
                                    },
                                ) + ' WIB',
                            ],
                            ['Peserta', booking.participant_count + ' orang'],
                            [
                                'Pemohon',
                                booking.applicant_name +
                                    ' • ' +
                                    booking.identity_number,
                            ],
                            ['Kontak', booking.phone],
                            ['Penyelenggara', booking.organizer_name],
                            ['Deskripsi', booking.event_description],
                        ].map(([a, b]) => (
                            <div
                                key={a}
                                className={a === 'Deskripsi' ? 'sm:col-span-2' : ''}
                            >
                                <dt className="muted text-sm">{a}</dt>
                                <dd className="mt-1">{b}</dd>
                            </div>
                        ))}
                    </dl>

                    {admin && (
                        <div className="mt-6">
                            <div className="muted mb-2 text-sm">
                                Tanda tangan pemohon
                            </div>
                            <img
                                className="max-h-28 rounded-xl border border-white/15 bg-white p-2"
                                src={route('bookings.signature', booking.id)}
                                alt="Tanda tangan pemohon"
                            />
                        </div>
                    )}

                    {booking.rejection_reason && (
                        <div className="rk-show-reason-reject">
                            <div className="font-medium">Alasan penolakan</div>
                            <p className="mt-1 text-sm">
                                {booking.rejection_reason}
                            </p>
                        </div>
                    )}

                    {booking.cancellation_reason && (
                        <div className="rk-show-reason-cancel">
                            <div className="font-medium">Alasan pembatalan</div>
                            <p className="mt-1 text-sm">
                                {booking.cancellation_reason}
                            </p>
                        </div>
                    )}

                    <div className="mt-6 flex flex-wrap gap-3">
                        {!admin && booking.status === 'pending' && future && (
                            <>
                                <Link
                                    className="btn btn-soft"
                                    href={route('bookings.edit', booking.id)}
                                >
                                    Edit
                                </Link>
                                <button
                                    className="btn btn-danger"
                                    onClick={() =>
                                        confirm('Batalkan pengajuan ini?') &&
                                        router.post(
                                            route('bookings.cancel', booking.id),
                                        )
                                    }
                                >
                                    Batalkan
                                </button>
                            </>
                        )}
                        {booking.status === 'approved' &&
                            booking.letter?.generation_status === 'ready' &&
                            !booking.letter.invalidated_at && (
                                <a
                                    className="btn btn-primary"
                                    href={route('bookings.letter', booking.id)}
                                >
                                    Unduh surat PDF
                                </a>
                            )}
                    </div>
                </section>

                <aside className="space-y-6">
                    <section className="glass p-6">
                        <h2 className="text-xl font-medium">Riwayat status</h2>
                        <div className="mt-4 space-y-4">
                            {booking.events.map((e) => (
                                <div
                                    key={e.id}
                                    className="rk-show-timeline-item"
                                >
                                    <div>{e.action}</div>
                                    <small className="muted">
                                        {new Date(e.created_at).toLocaleString(
                                            'id-ID',
                                            { timeZone: 'Asia/Jakarta' },
                                        )}{' '}
                                        WIB
                                    </small>
                                    {e.reason && (
                                        <p className="muted mt-1 text-sm">
                                            {e.reason}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>

                    {admin &&
                        ['pending', 'approved'].includes(booking.status) &&
                        future && (
                            <section className="glass p-6">
                                <h2 className="text-xl font-medium">
                                    Tindakan admin
                                </h2>
                                {booking.status === 'pending' && (
                                    <button
                                        className="btn btn-primary mt-4 w-full"
                                        onClick={() =>
                                            review.post(
                                                route(
                                                    'admin.bookings.approve',
                                                    booking.id,
                                                ),
                                            )
                                        }
                                        disabled={review.processing}
                                    >
                                        Setujui & terbitkan surat
                                    </button>
                                )}
                                <Field
                                    label={
                                        booking.status === 'pending'
                                            ? 'Alasan penolakan / pembatalan'
                                            : 'Alasan pembatalan'
                                    }
                                    error={review.errors.reason}
                                    className="mt-4 block"
                                >
                                    <textarea
                                        className="input"
                                        rows={3}
                                        value={review.data.reason}
                                        onChange={(e) =>
                                            review.setData(
                                                'reason',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Tuliskan alasan singkat..."
                                    />
                                </Field>
                                <div className="mt-3 flex gap-2">
                                    {booking.status === 'pending' && (
                                        <button
                                            className="btn btn-danger flex-1"
                                            onClick={() => post('reject')}
                                            disabled={review.processing}
                                        >
                                            Tolak
                                        </button>
                                    )}
                                    <button
                                        className="btn btn-light flex-1"
                                        onClick={() => post('cancel')}
                                        disabled={review.processing}
                                    >
                                        Batalkan
                                    </button>
                                </div>
                            </section>
                        )}
                </aside>
            </div>
        </AuthenticatedLayout>
    );
}

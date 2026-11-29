import { StatusBadge } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const ACTION_LABELS = {
    submitted: 'Pengajuan dikirim',
    approved: 'Disetujui admin',
    rejected: 'Ditolak admin',
    cancelled: 'Dibatalkan',
    updated: 'Pengajuan diperbarui',
    expired: 'Kedaluwarsa otomatis',
};

function CloseIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M6 6l12 12M18 6L6 18" />
        </svg>
    );
}

export default function Show({ booking, admin = false }) {
    const review = useForm({ reason: '' });
    const [actionModal, setActionModal] = useState(null); // null | 'approve' | 'reject' | 'cancel' | 'borrower-cancel'
    const [cancellingBorrower, setCancellingBorrower] = useState(false);

    const future = new Date(booking.starts_at) > new Date();
    const hasReadyLetter =
        booking.status === 'approved' &&
        booking.letter?.generation_status === 'ready' &&
        !booking.letter.invalidated_at;

    useEffect(() => {
        if (!actionModal) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (
                event.key === 'Escape' &&
                !review.processing &&
                !cancellingBorrower
            ) {
                closeActionModal();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [actionModal, review.processing, cancellingBorrower]);

    const openActionModal = (type) => {
        review.clearErrors();
        review.setData('reason', '');
        setActionModal(type);
    };

    const closeActionModal = () => {
        setActionModal(null);
        review.clearErrors();
        review.setData('reason', '');
    };

    const submitApprove = () => {
        review.post(route('admin.bookings.approve', booking.id), {
            preserveScroll: true,
            onSuccess: () => closeActionModal(),
        });
    };

    const submitReasonAction = (event) => {
        event.preventDefault();
        if (!actionModal) return;

        review.post(route(`admin.bookings.${actionModal}`, booking.id), {
            preserveScroll: true,
            onSuccess: () => closeActionModal(),
        });
    };

    const submitBorrowerCancel = () => {
        if (cancellingBorrower) return;
        setCancellingBorrower(true);
        router.post(
            route('bookings.cancel', booking.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setCancellingBorrower(false);
                    setActionModal(null);
                },
            },
        );
    };

    const formattedDate = new Date(booking.starts_at).toLocaleDateString(
        'id-ID',
        {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'Asia/Jakarta',
        },
    );

    const formattedStartTime = new Date(booking.starts_at).toLocaleTimeString(
        'id-ID',
        {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Asia/Jakarta',
        },
    );

    const formattedEndTime = booking.ends_at
        ? new Date(booking.ends_at).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Jakarta',
          })
        : '';

    const scheduleLabel = formattedEndTime
        ? `${formattedDate}, ${formattedStartTime}–${formattedEndTime} WIB`
        : `${formattedDate}, ${formattedStartTime} WIB`;

    return (
        <AuthenticatedLayout>
            <Head title={booking.reference} />

            <div
                className={`rk-detail-page${actionModal ? ' is-modal-open' : ''}`}
            >
                <div className="rk-detail-topbar">
                    <Link
                        href={route(admin ? 'admin.dashboard' : 'bookings.index')}
                        className="rk-detail-back"
                    >
                        ← {admin ? 'Kembali ke Dashboard' : 'Kembali ke Riwayat'}
                    </Link>
                </div>

                {/* Single Unified Aesthetic Glass Card */}
                <section className="rk-detail-card">
                    {/* Card Header */}
                    <div className="rk-detail-head">
                        <div className="min-w-0">
                            <span className="rk-detail-ref">
                                {booking.reference}
                            </span>
                            <h1>{booking.event_name}</h1>
                            <p className="rk-detail-sub">
                                {booking.room.name} • Gedung{' '}
                                {booking.room.building.name}
                            </p>
                        </div>
                        <StatusBadge
                            status={booking.display_status || booking.status}
                        />
                    </div>

                    {/* Structured Detail Grid */}
                    <dl className="rk-detail-grid">
                        <div className="rk-detail-tile rk-detail-tile--wide">
                            <dt>Jadwal peminjaman</dt>
                            <dd>{scheduleLabel}</dd>
                        </div>
                        <div className="rk-detail-tile">
                            <dt>Jumlah peserta</dt>
                            <dd>{booking.participant_count} orang</dd>
                        </div>
                        <div className="rk-detail-tile">
                            <dt>Organisasi / penyelenggara</dt>
                            <dd>{booking.organizer_name}</dd>
                        </div>
                        <div className="rk-detail-tile">
                            <dt>Pemohon</dt>
                            <dd>
                                {booking.applicant_name}
                                {booking.identity_number
                                    ? ` • ${booking.identity_number}`
                                    : ''}
                            </dd>
                        </div>
                        <div className="rk-detail-tile">
                            <dt>Nomor kontak</dt>
                            <dd>{booking.phone}</dd>
                        </div>
                        <div className="rk-detail-tile rk-detail-tile--full">
                            <dt>Deskripsi kegiatan</dt>
                            <dd className="rk-detail-desc">
                                {booking.event_description}
                            </dd>
                        </div>
                    </dl>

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

                    {/* Lower Integrated Section: Signature & Status History */}
                    <div
                        className={`rk-detail-lower${admin ? '' : ' is-single'}`}
                    >
                        {admin && (
                            <div className="rk-detail-subpanel">
                                <span className="rk-detail-subpanel-title">
                                    Tanda tangan pemohon
                                </span>
                                <div className="rk-detail-sig-box">
                                    <img
                                        src={route(
                                            'bookings.signature',
                                            booking.id,
                                        )}
                                        alt="Tanda tangan pemohon"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="rk-detail-subpanel">
                            <span className="rk-detail-subpanel-title">
                                Riwayat status
                            </span>
                            <div className="rk-detail-timeline">
                                {booking.events.map((e) => (
                                    <div
                                        key={e.id}
                                        className="rk-detail-timeline-item"
                                    >
                                        <span className="rk-detail-timeline-dot" />
                                        <div className="min-w-0">
                                            <div className="rk-detail-timeline-action">
                                                {ACTION_LABELS[e.action] ||
                                                    e.action}
                                            </div>
                                            <small className="rk-detail-timeline-time">
                                                {new Date(
                                                    e.created_at,
                                                ).toLocaleString('id-ID', {
                                                    timeZone: 'Asia/Jakarta',
                                                })}{' '}
                                                WIB
                                            </small>
                                            {e.reason && (
                                                <p className="rk-detail-timeline-reason">
                                                    {e.reason}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Unified Action Footer */}
                    <div className="rk-detail-footer">
                        <div className="rk-detail-footer-left">
                            {hasReadyLetter && (
                                <a
                                    className="rk-profile-btn rk-profile-btn--primary"
                                    href={route('bookings.letter', booking.id)}
                                >
                                    Unduh surat PDF
                                </a>
                            )}

                            {admin &&
                                booking.status === 'pending' &&
                                !future && (
                                    <span className="rk-detail-expired-note">
                                        Jadwal pengajuan ini sudah terlewat
                                        sehingga tidak dapat diubah.
                                    </span>
                                )}
                        </div>

                        <div className="rk-detail-footer-actions">
                            {!admin &&
                                booking.status === 'pending' &&
                                future && (
                                    <>
                                        <Link
                                            className="rk-profile-btn rk-profile-btn--secondary"
                                            href={route(
                                                'bookings.edit',
                                                booking.id,
                                            )}
                                        >
                                            Edit pengajuan
                                        </Link>
                                        <button
                                            type="button"
                                            className="rk-detail-btn-danger"
                                            onClick={() =>
                                                setActionModal(
                                                    'borrower-cancel',
                                                )
                                            }
                                        >
                                            Batalkan
                                        </button>
                                    </>
                                )}

                            {admin &&
                                booking.status === 'pending' &&
                                future && (
                                    <>
                                        <button
                                            type="button"
                                            className="rk-profile-btn rk-profile-btn--secondary"
                                            onClick={() =>
                                                openActionModal('cancel')
                                            }
                                        >
                                            Batalkan
                                        </button>
                                        <button
                                            type="button"
                                            className="rk-detail-btn-danger"
                                            onClick={() =>
                                                openActionModal('reject')
                                            }
                                        >
                                            Tolak
                                        </button>
                                        <button
                                            type="button"
                                            className="rk-profile-btn rk-profile-btn--primary"
                                            onClick={() =>
                                                openActionModal('approve')
                                            }
                                        >
                                            Setujui
                                        </button>
                                    </>
                                )}

                            {admin &&
                                booking.status === 'approved' &&
                                future && (
                                    <button
                                        type="button"
                                        className="rk-detail-btn-danger"
                                        onClick={() =>
                                            openActionModal('cancel')
                                        }
                                    >
                                        Batalkan pengajuan
                                    </button>
                                )}
                        </div>
                    </div>
                </section>
            </div>

            {/* Pop-up Card: Setujui Pengajuan */}
            {actionModal === 'approve' && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-approve-title"
                    onClick={() => {
                        if (!review.processing) closeActionModal();
                    }}
                >
                    <div
                        className="rk-popup-card rk-popup-card--compact"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    KONFIRMASI PERSETUJUAN
                                </span>
                                <h2 id="rk-approve-title">
                                    Setujui pengajuan ini?
                                </h2>
                                <p>
                                    Slot jadwal akan dikunci dan surat
                                    persetujuan PDF akan langsung diterbitkan
                                    untuk pemohon.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={closeActionModal}
                                disabled={review.processing}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <div className="rk-detail-modal-summary">
                            <div>
                                <span>Kegiatan</span>
                                <strong>{booking.event_name}</strong>
                            </div>
                            <div>
                                <span>Ruang</span>
                                <strong>
                                    {booking.room.name} •{' '}
                                    {booking.room.building.name}
                                </strong>
                            </div>
                            <div>
                                <span>Jadwal</span>
                                <strong>{scheduleLabel}</strong>
                            </div>
                        </div>

                        <div className="rk-popup-actions">
                            <button
                                type="button"
                                className="rk-profile-btn rk-profile-btn--secondary"
                                onClick={closeActionModal}
                                disabled={review.processing}
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                className="rk-profile-btn rk-profile-btn--primary"
                                onClick={submitApprove}
                                disabled={review.processing}
                            >
                                {review.processing
                                    ? 'Memproses...'
                                    : 'Ya, setujui & terbitkan surat'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Pop-up Card: Tolak / Batalkan (Admin) */}
            {(actionModal === 'reject' || actionModal === 'cancel') && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-reason-title"
                    onClick={() => {
                        if (!review.processing) closeActionModal();
                    }}
                >
                    <div
                        className="rk-popup-card rk-popup-card--compact"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    {actionModal === 'reject'
                                        ? 'TOLAK PENGAJUAN'
                                        : 'BATALKAN PENGAJUAN'}
                                </span>
                                <h2 id="rk-reason-title">
                                    {actionModal === 'reject'
                                        ? 'Tolak pengajuan ini?'
                                        : 'Batalkan pengajuan ini?'}
                                </h2>
                                <p>
                                    Tuliskan alasan singkat yang akan terlihat
                                    oleh pemohon pada riwayat pengajuan.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={closeActionModal}
                                disabled={review.processing}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form
                            onSubmit={submitReasonAction}
                            className="rk-popup-form"
                        >
                            <div className="rk-popup-field">
                                <label htmlFor="admin-action-reason">
                                    {actionModal === 'reject'
                                        ? 'Alasan penolakan'
                                        : 'Alasan pembatalan'}
                                </label>
                                <textarea
                                    id="admin-action-reason"
                                    rows={3}
                                    className="rk-popup-input"
                                    value={review.data.reason}
                                    onChange={(e) =>
                                        review.setData('reason', e.target.value)
                                    }
                                    placeholder="Contoh: Ruangan sedang dalam pemeliharaan pada tanggal tersebut..."
                                    autoFocus
                                />
                                {review.errors.reason && (
                                    <p className="rk-popup-error">
                                        {review.errors.reason}
                                    </p>
                                )}
                            </div>

                            <div className="rk-popup-actions">
                                <button
                                    type="button"
                                    className="rk-profile-btn rk-profile-btn--secondary"
                                    onClick={closeActionModal}
                                    disabled={review.processing}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="rk-detail-btn-danger"
                                    disabled={review.processing}
                                >
                                    {review.processing
                                        ? 'Memproses...'
                                        : actionModal === 'reject'
                                          ? 'Ya, tolak pengajuan'
                                          : 'Ya, batalkan pengajuan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Pop-up Card: Batalkan (Pemohon) */}
            {actionModal === 'borrower-cancel' && (
                <div
                    className="rk-logout-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-borrower-cancel-title"
                    onClick={() => {
                        if (!cancellingBorrower) setActionModal(null);
                    }}
                >
                    <div
                        className="rk-logout-card"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h2
                            id="rk-borrower-cancel-title"
                            className="rk-logout-title"
                        >
                            Batalkan pengajuan ini?
                        </h2>
                        <p className="rk-logout-text">
                            Pengajuan <span>{booking.event_name}</span> akan
                            dibatalkan dan slot jadwal kembali tersedia.
                        </p>
                        <div className="rk-logout-actions">
                            <button
                                type="button"
                                className="rk-logout-btn rk-logout-btn--cancel"
                                onClick={() => setActionModal(null)}
                                disabled={cancellingBorrower}
                            >
                                Kembali
                            </button>
                            <button
                                type="button"
                                className="rk-logout-btn rk-logout-btn--confirm"
                                onClick={submitBorrowerCancel}
                                disabled={cancellingBorrower}
                            >
                                {cancellingBorrower
                                    ? 'Membatalkan...'
                                    : 'Ya, batalkan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

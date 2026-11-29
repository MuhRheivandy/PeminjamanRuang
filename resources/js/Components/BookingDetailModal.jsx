import { StatusBadge } from '@/Components/UI';
import { useForm } from '@inertiajs/react';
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

export default function BookingDetailModal({ booking, onClose }) {
    const review = useForm({ reason: '' });
    const [mode, setMode] = useState('detail'); // 'detail' | 'approve' | 'reject' | 'cancel'

    useEffect(() => {
        setMode('detail');
        review.clearErrors();
        review.setData('reason', '');
    }, [booking?.id]);

    useEffect(() => {
        if (!booking) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key !== 'Escape' || review.processing) {
                return;
            }
            if (mode !== 'detail') {
                setMode('detail');
                review.clearErrors();
            } else {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [booking, mode, review.processing, onClose]);

    if (!booking) {
        return null;
    }

    const future = new Date(booking.starts_at) > new Date();
    const hasReadyLetter =
        booking.status === 'approved' &&
        booking.letter?.generation_status === 'ready' &&
        !booking.letter.invalidated_at;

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

    const openMode = (nextMode) => {
        review.clearErrors();
        review.setData('reason', '');
        setMode(nextMode);
    };

    const submitApprove = () => {
        review.post(route('admin.bookings.approve', booking.id), {
            preserveScroll: true,
            onSuccess: () => {
                setMode('detail');
            },
        });
    };

    const submitReason = (event) => {
        event.preventDefault();
        review.post(route(`admin.bookings.${mode}`, booking.id), {
            preserveScroll: true,
            onSuccess: () => {
                setMode('detail');
                review.setData('reason', '');
            },
        });
    };

    return (
        <div
            className="rk-popup-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-booking-popup-title"
            onClick={() => {
                if (!review.processing) {
                    onClose();
                }
            }}
        >
            <div
                className={`rk-popup-card ${mode === 'detail' ? 'rk-popup-card--detail' : 'rk-popup-card--compact'}`}
                onClick={(event) => event.stopPropagation()}
            >
                {mode === 'detail' && (
                    <>
                        <div className="rk-popup-head">
                            <div className="min-w-0">
                                <span className="rk-popup-eyebrow">
                                    {booking.reference}
                                </span>
                                <div className="mt-1 flex flex-wrap items-center gap-3">
                                    <h2
                                        id="rk-booking-popup-title"
                                        className="!mt-0"
                                    >
                                        {booking.event_name}
                                    </h2>
                                    <StatusBadge
                                        status={
                                            booking.display_status ||
                                            booking.status
                                        }
                                    />
                                </div>
                                <p>
                                    {booking.room?.name} • Gedung{' '}
                                    {booking.room?.building?.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={onClose}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <dl className="rk-detail-grid !mt-0">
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
                                <div className="font-medium">
                                    Alasan penolakan
                                </div>
                                <p className="mt-1 text-sm">
                                    {booking.rejection_reason}
                                </p>
                            </div>
                        )}

                        {booking.cancellation_reason && (
                            <div className="rk-show-reason-cancel">
                                <div className="font-medium">
                                    Alasan pembatalan
                                </div>
                                <p className="mt-1 text-sm">
                                    {booking.cancellation_reason}
                                </p>
                            </div>
                        )}

                        <div className="rk-detail-lower">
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

                            <div className="rk-detail-subpanel">
                                <span className="rk-detail-subpanel-title">
                                    Riwayat status
                                </span>
                                <div className="rk-detail-timeline">
                                    {(booking.events || []).map((e) => (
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
                                                        timeZone:
                                                            'Asia/Jakarta',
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

                        <div className="rk-detail-footer">
                            <div className="rk-detail-footer-left">
                                {hasReadyLetter && (
                                    <a
                                        className="rk-profile-btn rk-profile-btn--primary"
                                        href={route(
                                            'bookings.letter',
                                            booking.id,
                                        )}
                                    >
                                        Unduh surat PDF
                                    </a>
                                )}
                                {booking.status === 'pending' && !future && (
                                    <span className="rk-detail-expired-note">
                                        Jadwal sudah terlewat sehingga tidak
                                        dapat diubah.
                                    </span>
                                )}
                            </div>

                            <div className="rk-detail-footer-actions">
                                {booking.status === 'pending' && future && (
                                    <>
                                        <button
                                            type="button"
                                            className="rk-profile-btn rk-profile-btn--secondary"
                                            onClick={() => openMode('cancel')}
                                        >
                                            Batalkan
                                        </button>
                                        <button
                                            type="button"
                                            className="rk-detail-btn-danger"
                                            onClick={() => openMode('reject')}
                                        >
                                            Tolak
                                        </button>
                                        <button
                                            type="button"
                                            className="rk-profile-btn rk-profile-btn--primary"
                                            onClick={() => openMode('approve')}
                                        >
                                            Setujui
                                        </button>
                                    </>
                                )}

                                {booking.status === 'approved' && future && (
                                    <button
                                        type="button"
                                        className="rk-detail-btn-danger"
                                        onClick={() => openMode('cancel')}
                                    >
                                        Batalkan pengajuan
                                    </button>
                                )}
                            </div>
                        </div>
                    </>
                )}

                {mode === 'approve' && (
                    <>
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    KONFIRMASI PERSETUJUAN
                                </span>
                                <h2 id="rk-booking-popup-title">
                                    Setujui pengajuan ini?
                                </h2>
                                <p>
                                    Slot jadwal akan dikunci dan surat
                                    persetujuan PDF akan langsung diterbitkan.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={() => setMode('detail')}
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
                                    {booking.room?.name} •{' '}
                                    {booking.room?.building?.name}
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
                                onClick={() => setMode('detail')}
                                disabled={review.processing}
                            >
                                Kembali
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
                    </>
                )}

                {(mode === 'reject' || mode === 'cancel') && (
                    <>
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    {mode === 'reject'
                                        ? 'TOLAK PENGAJUAN'
                                        : 'BATALKAN PENGAJUAN'}
                                </span>
                                <h2 id="rk-booking-popup-title">
                                    {mode === 'reject'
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
                                onClick={() => setMode('detail')}
                                disabled={review.processing}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={submitReason} className="rk-popup-form">
                            <div className="rk-popup-field">
                                <label htmlFor="modal-action-reason">
                                    {mode === 'reject'
                                        ? 'Alasan penolakan'
                                        : 'Alasan pembatalan'}
                                </label>
                                <textarea
                                    id="modal-action-reason"
                                    rows={3}
                                    className="rk-popup-input"
                                    value={review.data.reason}
                                    onChange={(e) =>
                                        review.setData('reason', e.target.value)
                                    }
                                    placeholder="Tuliskan alasan singkat..."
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
                                    onClick={() => setMode('detail')}
                                    disabled={review.processing}
                                >
                                    Kembali
                                </button>
                                <button
                                    type="submit"
                                    className="rk-detail-btn-danger"
                                    disabled={review.processing}
                                >
                                    {review.processing
                                        ? 'Memproses...'
                                        : mode === 'reject'
                                          ? 'Ya, tolak pengajuan'
                                          : 'Ya, batalkan pengajuan'}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}

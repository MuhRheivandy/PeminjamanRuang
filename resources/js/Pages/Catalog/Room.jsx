import '@/../css/room-availability.css';
import { Field, StatusBadge } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

const START_HOUR = 5;
const END_HOUR = 22;
const HOUR_HEIGHT = 64;
const TOTAL_HOURS = END_HOUR - START_HOUR;
const HOURS = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);
const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const TIME_OPTIONS = (() => {
    const list = [];
    for (let h = START_HOUR; h < END_HOUR; h++) {
        list.push(`${String(h).padStart(2, '0')}:00`);
        list.push(`${String(h).padStart(2, '0')}:30`);
    }
    list.push('22:00');
    return list;
})();

function ChevronLeftIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
        </svg>
    );
}

function ChevronRightIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
        </svg>
    );
}

const handleEdgeGlowMove = (event) => {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const edgeDist = Math.min(x, y, rect.width - x, rect.height - y);
    const threshold = Math.min(72, Math.min(rect.width, rect.height) * 0.42);
    const intensity = Math.max(0, Math.min(1, 1 - edgeDist / threshold));

    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--edge-glow', intensity.toFixed(3));
};

const handleEdgeGlowLeave = (event) => {
    event.currentTarget.style.setProperty('--edge-glow', '0');
};

const makeUuid = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
};

const toIsoDate = (year, monthIndex, day) =>
    `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

const parseIsoDate = (iso) => {
    const [y, m, d] = (iso || '').split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
};

const addDaysIso = (iso, delta) => {
    const dt = parseIsoDate(iso);
    dt.setDate(dt.getDate() + delta);
    return toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
};

const jakartaTodayIso = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());

const formatLongDate = (iso) =>
    new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(parseIsoDate(iso));

const formatMonthTitle = (year, monthIndex) =>
    new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
    }).format(new Date(year, monthIndex, 1));

const toMinutes = (hhmm) => {
    if (hhmm === '24:00') return 24 * 60;
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
};

const buildCalendarCells = (year, monthIndex) => {
    const first = new Date(year, monthIndex, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const prevDays = new Date(year, monthIndex, 0).getDate();
    const cells = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
        const d = prevDays - i;
        const dt = new Date(year, monthIndex - 1, d);
        cells.push({
            iso: toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()),
            day: d,
            outside: true,
        });
    }
    for (let d = 1; d <= daysInMonth; d++) {
        cells.push({
            iso: toIsoDate(year, monthIndex, d),
            day: d,
            outside: false,
        });
    }
    while (cells.length < 42) {
        const d = cells.length - (startWeekday + daysInMonth) + 1;
        const dt = new Date(year, monthIndex + 1, d);
        cells.push({
            iso: toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()),
            day: d,
            outside: true,
        });
    }
    return cells;
};

export default function Room({ room, date, schedule }) {
    const user = usePage().props.auth.user;
    const todayIso = useMemo(() => jakartaTodayIso(), []);
    const minBookableDate = useMemo(() => addDaysIso(todayIso, 1), [todayIso]);
    const maintenanceReason = room.building?.is_maintenance
        ? room.building.maintenance_reason || 'Gedung sedang dalam perbaikan.'
        : room.is_maintenance
          ? room.maintenance_reason || 'Ruangan sedang dalam perbaikan.'
          : null;
    const isBookableDate = date >= minBookableDate && !maintenanceReason;
    const selectedDateObj = useMemo(() => parseIsoDate(date), [date]);

    const [viewMonth, setViewMonth] = useState({
        year: selectedDateObj.getFullYear(),
        month: selectedDateObj.getMonth(),
    });
    const [modalOpen, setModalOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [sigMode, setSigMode] = useState('draw');
    const [sigConfirmed, setSigConfirmed] = useState(false);
    const [sigUploadPreview, setSigUploadPreview] = useState('');
    const canvasRef = useRef(null);
    const drawingRef = useRef(false);
    const hasInkRef = useRef(false);

    const { data, setData, post, processing, errors, clearErrors, transform } =
        useForm({
            room_id: room.id,
            date,
            start: '08:00',
            end: '09:00',
            event_name: '',
            event_description: '',
            participant_count: '',
            applicant_name: user.name || '',
            identity_number: user.identity_number || '',
            phone: user.phone || '',
            organizer_name: '',
            ktm: null,
            logo: null,
            signature: null,
            signature_data: '',
            consent: false,
            request_key: makeUuid(),
        });

    useEffect(() => {
        setViewMonth({
            year: selectedDateObj.getFullYear(),
            month: selectedDateObj.getMonth(),
        });
    }, [selectedDateObj]);

    useEffect(() => {
        if (modalOpen) return undefined;
        const tick = () =>
            document.visibilityState === 'visible' &&
            router.reload({ only: ['schedule'], preserveState: true });
        const id = setInterval(tick, 30000);
        document.addEventListener('visibilitychange', tick);
        return () => {
            clearInterval(id);
            document.removeEventListener('visibilitychange', tick);
        };
    }, [modalOpen]);

    useEffect(() => {
        if (!modalOpen) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setModalOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [modalOpen]);

    useEffect(() => {
        if (!modalOpen || step !== 3 || sigMode !== 'draw' || sigConfirmed) return;
        const c = canvasRef.current;
        if (!c) return;
        const ctx = c.getContext('2d');
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#111827';
        if (data.signature_data) {
            const img = new Image();
            img.onload = () => {
                ctx.clearRect(0, 0, c.width, c.height);
                ctx.drawImage(img, 0, 0, c.width, c.height);
                hasInkRef.current = true;
            };
            img.src = data.signature_data;
        }
    }, [modalOpen, step, sigMode, sigConfirmed]);

    useEffect(
        () => () => {
            if (sigUploadPreview) URL.revokeObjectURL(sigUploadPreview);
        },
        [sigUploadPreview],
    );

    const selectDate = (nextIso) => {
        router.get(
            route('rooms.show', room.slug),
            { date: nextIso },
            { preserveScroll: true },
        );
    };

    const shiftMonth = (delta) => {
        setViewMonth((prev) => {
            const dt = new Date(prev.year, prev.month + delta, 1);
            return { year: dt.getFullYear(), month: dt.getMonth() };
        });
    };

    const openBookingModal = (startTime = '08:00', endTime = '09:00') => {
        clearErrors();
        setStep(1);
        setData((prev) => ({
            ...prev,
            room_id: room.id,
            date,
            start: startTime,
            end: endTime,
            request_key: makeUuid(),
        }));
        setModalOpen(true);
    };

    const openSlot = (hour) => {
        const startStr = `${String(hour).padStart(2, '0')}:00`;
        const endHour = Math.min(END_HOUR, hour + 1);
        const endStr = `${String(endHour).padStart(2, '0')}:00`;
        openBookingModal(startStr, endStr);
    };

    const getCanvasPos = (e) => {
        const c = canvasRef.current;
        const r = c.getBoundingClientRect();
        return [
            (e.clientX - r.left) * (c.width / r.width),
            (e.clientY - r.top) * (c.height / r.height),
        ];
    };

    const startDraw = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        const c = canvasRef.current;
        if (!c) return;
        try {
            c.setPointerCapture(e.pointerId);
        } catch {}
        drawingRef.current = true;
        hasInkRef.current = true;
        const [x, y] = getCanvasPos(e);
        const ctx = c.getContext('2d');
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#111827';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.1, y + 0.1);
        ctx.stroke();
    };

    const moveDraw = (e) => {
        if (!drawingRef.current) return;
        e.preventDefault();
        const c = canvasRef.current;
        if (!c) return;
        const [x, y] = getCanvasPos(e);
        const ctx = c.getContext('2d');
        ctx.lineTo(x, y);
        ctx.stroke();
    };

    const stopDraw = (e) => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        const c = canvasRef.current;
        if (!c) return;
        try {
            if (e?.pointerId !== undefined && c.hasPointerCapture(e.pointerId)) {
                c.releasePointerCapture(e.pointerId);
            }
        } catch {}
        setData('signature_data', c.toDataURL('image/png'));
    };

    const clearSignatureCanvas = () => {
        const c = canvasRef.current;
        if (c) {
            c.getContext('2d').clearRect(0, 0, c.width, c.height);
        }
        hasInkRef.current = false;
        setSigConfirmed(false);
        setData('signature_data', '');
    };

    const handleSignatureUpload = (file) => {
        if (sigUploadPreview) URL.revokeObjectURL(sigUploadPreview);
        if (file) {
            setSigUploadPreview(URL.createObjectURL(file));
            setData('signature', file);
        } else {
            setSigUploadPreview('');
            setData('signature', null);
        }
    };

    const submitBooking = (e) => {
        e.preventDefault();
        transform((d) => ({
            ...d,
            signature: sigMode === 'upload' ? d.signature : null,
            signature_data: sigMode === 'draw' ? d.signature_data : null,
        }));
        post(route('bookings.store'), {
            forceFormData: true,
            onError: (errs) => {
                if (
                    errs.date ||
                    errs.start ||
                    errs.end ||
                    errs.event_name ||
                    errs.event_description ||
                    errs.participant_count ||
                    errs.organizer_name
                ) {
                    setStep(1);
                } else if (
                    errs.applicant_name ||
                    errs.identity_number ||
                    errs.phone ||
                    errs.ktm ||
                    errs.logo
                ) {
                    setStep(2);
                } else {
                    setStep(3);
                }
            },
        });
    };

    const calendarCells = useMemo(
        () => buildCalendarCells(viewMonth.year, viewMonth.month),
        [viewMonth.year, viewMonth.month],
    );

    const occupiedMinutes = useMemo(
        () =>
            schedule.reduce((total, item) => {
                const startM = Math.max(START_HOUR * 60, toMinutes(item.start));
                const endM = Math.min(END_HOUR * 60, toMinutes(item.end));
                return total + Math.max(0, endM - startM);
            }, 0),
        [schedule],
    );

    const occupiedHoursLabel = `${(occupiedMinutes / 60).toFixed(occupiedMinutes % 60 ? 1 : 0)} jam`;
    const freeMinutes = Math.max(0, TOTAL_HOURS * 60 - occupiedMinutes);
    const freeHoursLabel = `${(freeMinutes / 60).toFixed(freeMinutes % 60 ? 1 : 0)} jam`;

    return (
        <AuthenticatedLayout backgroundVariant="neon-white">
            <Head title={`Ketersediaan ${room.name}`} />

            <div className={`rk-avail-page${modalOpen ? ' is-modal-open' : ''}`}>
                <div className="rk-sidebar-title">
                    <h1>{room.name}</h1>
                    <p>Kapasitas {room.capacity} orang</p>
                </div>

                <div className="rk-avail-grid">
                    <aside className="rk-avail-sidebar">
                        <section
                            className="rk-doff-glass rk-edge-glow rk-cal-card"
                            onMouseMove={handleEdgeGlowMove}
                            onMouseLeave={handleEdgeGlowLeave}
                        >
                            <div className="rk-cal-head">
                                <span className="rk-cal-month">
                                    {formatMonthTitle(
                                        viewMonth.year,
                                        viewMonth.month,
                                    )}
                                </span>
                                <div className="rk-cal-nav">
                                    <button
                                        type="button"
                                        onClick={() => shiftMonth(-1)}
                                        aria-label="Bulan sebelumnya"
                                    >
                                        <ChevronLeftIcon />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => shiftMonth(1)}
                                        aria-label="Bulan berikutnya"
                                    >
                                        <ChevronRightIcon />
                                    </button>
                                </div>
                            </div>

                            <div className="rk-cal-weekdays">
                                {WEEKDAYS.map((day) => (
                                    <span key={day}>{day}</span>
                                ))}
                            </div>

                            <div className="rk-cal-days">
                                {calendarCells.map((cell) => {
                                    const isSelected = cell.iso === date;
                                    const isToday = cell.iso === todayIso;
                                    return (
                                        <button
                                            key={cell.iso}
                                            type="button"
                                            onClick={() => selectDate(cell.iso)}
                                            className={`rk-cal-day${cell.outside ? ' is-outside' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                                        >
                                            {cell.day}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="rk-cal-quick">
                                <button
                                    type="button"
                                    onClick={() => selectDate(todayIso)}
                                >
                                    Hari ini
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        selectDate(addDaysIso(todayIso, 1))
                                    }
                                >
                                    Besok
                                </button>
                            </div>
                        </section>

                        <section
                            className="rk-doff-glass rk-edge-glow rk-summary-card"
                            onMouseMove={handleEdgeGlowMove}
                            onMouseLeave={handleEdgeGlowLeave}
                        >
                            <div className="rk-summary-stats">
                                <div className="rk-summary-stat">
                                    <span>Tersedia</span>
                                    <strong>{freeHoursLabel}</strong>
                                </div>
                                <div className="rk-summary-stat">
                                    <span>Terpakai</span>
                                    <strong>{occupiedHoursLabel}</strong>
                                </div>
                            </div>
                            <div className="rk-legend-list">
                                <div className="rk-legend-item">
                                    <span className="rk-legend-swatch rk-legend-swatch--approved" />
                                    <span>Disetujui (slot terkunci)</span>
                                </div>
                                <div className="rk-legend-item">
                                    <span className="rk-legend-swatch rk-legend-swatch--pending" />
                                    <span>Menunggu persetujuan admin</span>
                                </div>
                                <div className="rk-legend-item">
                                    <span className="rk-legend-swatch rk-legend-swatch--free" />
                                    <span>Slot kosong (klik untuk ajukan)</span>
                                </div>
                            </div>
                        </section>

                        <section
                            className="rk-doff-glass rk-edge-glow rk-status-card"
                            onMouseMove={handleEdgeGlowMove}
                            onMouseLeave={handleEdgeGlowLeave}
                        >
                            <span className="rk-avail-dot" />
                            <span>
                                {schedule.length
                                    ? `${schedule.length} jadwal terisi hari ini`
                                    : 'Tersedia penuh hari ini'}
                            </span>
                        </section>

                        <Link
                            className="rk-doff-glass rk-edge-glow rk-sidebar-back"
                            href={route('buildings.show', room.building.slug)}
                            onMouseMove={handleEdgeGlowMove}
                            onMouseLeave={handleEdgeGlowLeave}
                        >
                            <ChevronLeftIcon />
                            <span>Kembali ke Gedung {room.building.name}</span>
                        </Link>
                    </aside>

                    <section
                        className="rk-doff-glass rk-edge-glow rk-timeline-card"
                        onMouseMove={handleEdgeGlowMove}
                        onMouseLeave={handleEdgeGlowLeave}
                    >
                        <div className="rk-timeline-head">
                            <div className="rk-timeline-date-wrap">
                                <button
                                    type="button"
                                    className="rk-timeline-day-btn"
                                    onClick={() =>
                                        selectDate(addDaysIso(date, -1))
                                    }
                                    aria-label="Hari sebelumnya"
                                >
                                    <ChevronLeftIcon />
                                </button>
                                <h2>{formatLongDate(date)}</h2>
                                <button
                                    type="button"
                                    className="rk-timeline-day-btn"
                                    onClick={() =>
                                        selectDate(addDaysIso(date, 1))
                                    }
                                    aria-label="Hari berikutnya"
                                >
                                    <ChevronRightIcon />
                                </button>
                            </div>
                            <span className="rk-timeline-hint">
                                Jam operasional 05.00 – 22.00 WIB
                            </span>
                        </div>

                        {maintenanceReason ? (
                            <div className="rk-timeline-empty-banner rk-timeline-maint-banner">
                                <span>
                                    <strong>Ruangan dalam perbaikan:</strong>{' '}
                                    {maintenanceReason}
                                </span>
                            </div>
                        ) : !isBookableDate ? (
                            <div className="rk-timeline-empty-banner rk-timeline-locked-banner">
                                <span>
                                    Pengajuan peminjaman minimal H-1 sebelum
                                    tanggal kegiatan. Tanggal ini hanya untuk
                                    melihat jadwal.
                                </span>
                                <button
                                    type="button"
                                    className="rk-timeline-jump-btn"
                                    onClick={() => selectDate(minBookableDate)}
                                >
                                    Pilih besok →
                                </button>
                            </div>
                        ) : !schedule.length ? (
                            <div className="rk-timeline-empty-banner">
                                <span>
                                    Belum ada jadwal aktif pada tanggal ini.
                                    Klik jam di bawah untuk langsung mengajukan.
                                </span>
                            </div>
                        ) : null}

                        <div className="rk-timeline-scroll">
                            <div className="rk-timeline-body">
                            <div className="rk-timeline-hours">
                                {HOURS.map((hour) => (
                                    <div
                                        key={hour}
                                        className="rk-timeline-hour-label"
                                    >
                                        {String(hour).padStart(2, '0')}:00
                                    </div>
                                ))}
                                <div className="rk-timeline-hour-label rk-timeline-hour-label--end">
                                    22:00
                                </div>
                            </div>

                            <div className="rk-timeline-canvas">
                                {HOURS.map((hour) => (
                                    <button
                                        key={hour}
                                        type="button"
                                        disabled={!isBookableDate}
                                        className={`rk-timeline-slot-row${!isBookableDate ? ' is-locked' : ''}`}
                                        onClick={() =>
                                            isBookableDate && openSlot(hour)
                                        }
                                    >
                                        {isBookableDate && (
                                            <span className="rk-timeline-slot-cta">
                                                + Ajukan{' '}
                                                {String(hour).padStart(2, '0')}
                                                :00
                                            </span>
                                        )}
                                    </button>
                                ))}

                                {schedule.map((item) => {
                                    const startM = Math.max(
                                        START_HOUR * 60,
                                        toMinutes(item.start),
                                    );
                                    const endM = Math.min(
                                        END_HOUR * 60,
                                        toMinutes(item.end),
                                    );
                                    const topPx =
                                        ((startM - START_HOUR * 60) / 60) *
                                        HOUR_HEIGHT;
                                    const heightPx = Math.max(
                                        52,
                                        ((endM - startM) / 60) * HOUR_HEIGHT -
                                            8,
                                    );
                                    const statusClass =
                                        item.status === 'approved'
                                            ? 'rk-booking-block--approved'
                                            : 'rk-booking-block--pending';

                                    return (
                                        <article
                                            key={item.id}
                                            className={`rk-booking-block ${statusClass}`}
                                            style={{
                                                top: `${topPx + 4}px`,
                                                height: `${heightPx}px`,
                                            }}
                                        >
                                            <span
                                                className="rk-booking-stem"
                                                aria-hidden="true"
                                            />
                                            <span
                                                className="rk-booking-pin"
                                                aria-hidden="true"
                                            />
                                            <div className="rk-booking-top">
                                                <h3 className="rk-booking-event">
                                                    {item.event_name}
                                                </h3>
                                                <div className="rk-booking-meta">
                                                    <span className="rk-booking-time-pill">
                                                        {item.start} –{' '}
                                                        {item.end} WIB
                                                    </span>
                                                    <StatusBadge
                                                        status={item.status}
                                                    />
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                        </div>
                    </section>
                </div>
            </div>

            {modalOpen ? (
                <div
                    className="rk-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-booking-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setModalOpen(false);
                    }}
                >
                    <div className="rk-modal-card">
                        <div className="rk-modal-head">
                            <div>
                                <span className="eyebrow">
                                    Ajukan peminjaman
                                </span>
                                <h2 id="rk-booking-modal-title">{room.name}</h2>
                                <p>
                                    Gedung {room.building.name} • Kapasitas{' '}
                                    {room.capacity} orang
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-modal-close"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup formulir"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <div className="rk-modal-steps">
                            {[
                                [1, 'Jadwal & Kegiatan'],
                                [2, 'Pemohon'],
                                [3, 'Tanda Tangan'],
                            ].map(([num, label]) => (
                                <button
                                    key={num}
                                    type="button"
                                    onClick={() => setStep(num)}
                                    className={`rk-modal-step-pill${step === num ? ' is-active' : ''}${step > num ? ' is-done' : ''}`}
                                >
                                    <span>0{num}</span>
                                    <span>{label}</span>
                                </button>
                            ))}
                        </div>

                        <form onSubmit={submitBooking}>
                            {step === 1 ? (
                                <div className="form-grid">
                                    <Field label="Tanggal" error={errors.date}>
                                        <input
                                            className="input"
                                            type="date"
                                            value={data.date}
                                            onChange={(e) =>
                                                setData('date', e.target.value)
                                            }
                                        />
                                    </Field>
                                    <div className="grid grid-cols-2 gap-3">
                                        <Field
                                            label="Mulai"
                                            error={errors.start}
                                        >
                                            <select
                                                className="input"
                                                value={data.start}
                                                onChange={(e) =>
                                                    setData(
                                                        'start',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                {TIME_OPTIONS.slice(0, -1).map(
                                                    (t) => (
                                                        <option
                                                            key={t}
                                                            value={t}
                                                        >
                                                            {t}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </Field>
                                        <Field
                                            label="Selesai"
                                            error={errors.end}
                                        >
                                            <select
                                                className="input"
                                                value={data.end}
                                                onChange={(e) =>
                                                    setData(
                                                        'end',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                {TIME_OPTIONS.slice(1).map(
                                                    (t) => (
                                                        <option
                                                            key={t}
                                                            value={t}
                                                        >
                                                            {t}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </Field>
                                    </div>
                                    <Field
                                        className="span-2"
                                        label="Nama kegiatan"
                                        error={errors.event_name}
                                    >
                                        <input
                                            className="input"
                                            placeholder="Contoh: Seminar Kesehatan Mahasiswa"
                                            value={data.event_name}
                                            onChange={(e) =>
                                                setData(
                                                    'event_name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        className="span-2"
                                        label="Deskripsi kegiatan"
                                        error={errors.event_description}
                                    >
                                        <textarea
                                            className="input"
                                            placeholder="Jelaskan singkat tujuan dan rangkaian kegiatan..."
                                            value={data.event_description}
                                            onChange={(e) =>
                                                setData(
                                                    'event_description',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label={`Jumlah peserta (maks. ${room.capacity})`}
                                        error={errors.participant_count}
                                    >
                                        <input
                                            className="input"
                                            type="number"
                                            min="1"
                                            max={room.capacity}
                                            value={data.participant_count}
                                            onChange={(e) =>
                                                setData(
                                                    'participant_count',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Organisasi / unit"
                                        error={errors.organizer_name}
                                    >
                                        <input
                                            className="input"
                                            placeholder="Contoh: Himpunan / UKM / Fakultas"
                                            value={data.organizer_name}
                                            onChange={(e) =>
                                                setData(
                                                    'organizer_name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            ) : null}

                            {step === 2 ? (
                                <div className="form-grid">
                                    <Field
                                        label="Nama pemohon"
                                        error={errors.applicant_name}
                                    >
                                        <input
                                            className="input"
                                            value={data.applicant_name}
                                            onChange={(e) =>
                                                setData(
                                                    'applicant_name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="NIM / NIP"
                                        error={errors.identity_number}
                                    >
                                        <input
                                            className="input"
                                            value={data.identity_number}
                                            onChange={(e) =>
                                                setData(
                                                    'identity_number',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Nomor kontak"
                                        error={errors.phone}
                                    >
                                        <input
                                            className="input"
                                            value={data.phone}
                                            onChange={(e) =>
                                                setData('phone', e.target.value)
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Upload KTM pemohon (maks. 2 MB)"
                                        error={errors.ktm}
                                    >
                                        <input
                                            className="input pt-2"
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            onChange={(e) =>
                                                setData(
                                                    'ktm',
                                                    e.target.files[0],
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        className="span-2"
                                        label="Logo penyelenggara (opsional, maks. 2 MB)"
                                        error={errors.logo}
                                    >
                                        <input
                                            className="input pt-2"
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            onChange={(e) =>
                                                setData(
                                                    'logo',
                                                    e.target.files[0],
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            ) : null}

                            {step === 3 ? (
                                <div>
                                    <div className="rk-modal-preview">
                                        <div className="text-white">
                                            {data.event_name || 'Nama kegiatan'}
                                        </div>
                                        <div className="muted mt-1">
                                            {data.date} • {data.start}–
                                            {data.end} WIB •{' '}
                                            {data.participant_count || 0}{' '}
                                            peserta
                                        </div>
                                        <div className="muted">
                                            {data.applicant_name} •{' '}
                                            {data.organizer_name || '-'}
                                        </div>
                                    </div>

                                    <Field
                                        label="Tanda tangan digital"
                                        error={
                                            errors.signature ||
                                            errors.signature_data
                                        }
                                    >
                                        <div className="rk-sig-tabs">
                                            <button
                                                type="button"
                                                className={`rk-sig-tab${sigMode === 'draw' ? ' is-active' : ''}`}
                                                onClick={() => setSigMode('draw')}
                                            >
                                                Gambar langsung
                                            </button>
                                            <button
                                                type="button"
                                                className={`rk-sig-tab${sigMode === 'upload' ? ' is-active' : ''}`}
                                                onClick={() =>
                                                    setSigMode('upload')
                                                }
                                            >
                                                Unggah gambar
                                            </button>
                                        </div>

                                        {sigMode === 'draw' ? (
                                            <div className="rk-sig-panel">
                                                {sigConfirmed &&
                                                data.signature_data ? (
                                                    <div className="rk-sig-locked">
                                                        <img
                                                            src={
                                                                data.signature_data
                                                            }
                                                            alt="Pratinjau tanda tangan"
                                                            className="rk-sig-preview-img"
                                                        />
                                                        <div className="rk-sig-bar">
                                                            <span className="rk-sig-status rk-sig-status--ok">
                                                                ✓ Tanda tangan
                                                                dipakai
                                                            </span>
                                                            <div className="rk-sig-actions">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-light rk-sig-btn"
                                                                    onClick={() =>
                                                                        setSigConfirmed(
                                                                            false,
                                                                        )
                                                                    }
                                                                >
                                                                    Ubah
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-light rk-sig-btn"
                                                                    onClick={
                                                                        clearSignatureCanvas
                                                                    }
                                                                >
                                                                    Bersihkan
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="rk-sig-canvas-wrap">
                                                            <canvas
                                                                ref={canvasRef}
                                                                width={640}
                                                                height={160}
                                                                className="rk-sig-canvas"
                                                                onPointerDown={
                                                                    startDraw
                                                                }
                                                                onPointerMove={
                                                                    moveDraw
                                                                }
                                                                onPointerUp={
                                                                    stopDraw
                                                                }
                                                                onPointerCancel={
                                                                    stopDraw
                                                                }
                                                            />
                                                            {!data.signature_data ? (
                                                                <span
                                                                    className="rk-sig-placeholder"
                                                                    aria-hidden="true"
                                                                >
                                                                    Goreskan
                                                                    tanda tangan
                                                                    di area ini
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                        <div className="rk-sig-bar">
                                                            <span
                                                                className={`rk-sig-status${data.signature_data ? ' rk-sig-status--ready' : ''}`}
                                                            >
                                                                {data.signature_data
                                                                    ? 'Tanda tangan tergambar'
                                                                    : 'Belum ada goresan'}
                                                            </span>
                                                            <div className="rk-sig-actions">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-light rk-sig-btn"
                                                                    disabled={
                                                                        !data.signature_data
                                                                    }
                                                                    onClick={
                                                                        clearSignatureCanvas
                                                                    }
                                                                >
                                                                    Bersihkan
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-primary rk-sig-btn"
                                                                    disabled={
                                                                        !data.signature_data
                                                                    }
                                                                    onClick={() =>
                                                                        setSigConfirmed(
                                                                            true,
                                                                        )
                                                                    }
                                                                >
                                                                    Gunakan tanda
                                                                    tangan ini
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="rk-sig-panel">
                                                {sigUploadPreview ? (
                                                    <div className="rk-sig-locked">
                                                        <img
                                                            src={
                                                                sigUploadPreview
                                                            }
                                                            alt="Pratinjau unggahan tanda tangan"
                                                            className="rk-sig-preview-img"
                                                        />
                                                        <div className="rk-sig-bar">
                                                            <span className="rk-sig-status rk-sig-status--ok">
                                                                ✓{' '}
                                                                {data.signature
                                                                    ?.name ||
                                                                    'Gambar tanda tangan dipakai'}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                className="btn btn-light rk-sig-btn"
                                                                onClick={() =>
                                                                    handleSignatureUpload(
                                                                        null,
                                                                    )
                                                                }
                                                            >
                                                                Hapus / Ganti
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <label className="rk-sig-upload-box">
                                                        <input
                                                            type="file"
                                                            className="sr-only"
                                                            accept="image/png,image/jpeg"
                                                            onChange={(e) =>
                                                                handleSignatureUpload(
                                                                    e.target
                                                                        .files?.[0] ||
                                                                        null,
                                                                )
                                                            }
                                                        />
                                                        <strong>
                                                            Klik untuk pilih
                                                            gambar tanda tangan
                                                        </strong>
                                                        <span>
                                                            Format PNG atau JPG,
                                                            maksimal 2 MB
                                                        </span>
                                                    </label>
                                                )}
                                            </div>
                                        )}
                                    </Field>

                                    <label className="mt-4 flex items-start gap-3 text-sm text-white/85">
                                        <input
                                            className="mt-1"
                                            type="checkbox"
                                            checked={data.consent}
                                            onChange={(e) =>
                                                setData(
                                                    'consent',
                                                    e.target.checked,
                                                )
                                            }
                                        />
                                        <span>
                                            Saya menyetujui tata tertib versi
                                            2026-11 dan menyatakan data
                                            pengajuan benar.
                                        </span>
                                    </label>
                                    {errors.consent ? (
                                        <div className="error">
                                            {errors.consent}
                                        </div>
                                    ) : null}

                                    <div className="rk-modal-notice">
                                        Pratinjau — slot ditahan pending, surat
                                        final terbit setelah disetujui admin.
                                    </div>
                                </div>
                            ) : null}

                            <div className="rk-modal-footer">
                                {step > 1 ? (
                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={() => setStep(step - 1)}
                                    >
                                        Kembali
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={() => setModalOpen(false)}
                                    >
                                        Batal
                                    </button>
                                )}

                                {step < 3 ? (
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={() => setStep(step + 1)}
                                    >
                                        Lanjut
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="btn btn-primary"
                                    >
                                        {processing
                                            ? 'Mengirim…'
                                            : 'Kirim pengajuan'}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AuthenticatedLayout>
    );
}

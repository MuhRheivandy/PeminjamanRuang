import '@/../css/room-availability.css';
import BookingDetailModal from '@/Components/BookingDetailModal';
import GlideSelect from '@/Components/GlideSelect';
import { BookingTable, Empty, PageTitle } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

const STATUS_OPTIONS = [
    { value: '', label: 'Semua status', tag: 'Semua' },
    { value: 'pending', label: 'Menunggu', tag: 'Proses' },
    { value: 'approved', label: 'Disetujui', tag: 'Aktif' },
    { value: 'rejected', label: 'Ditolak', tag: 'Admin' },
    { value: 'cancelled', label: 'Dibatalkan', tag: 'Batal' },
    { value: 'expired', label: 'Kedaluwarsa', tag: 'Lewat' },
];

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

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

const formatMonthTitle = (year, monthIndex) =>
    new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
    }).format(new Date(year, monthIndex, 1));

const formatLongDate = (iso) =>
    new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(parseIsoDate(iso));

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

const formatPaginationLabel = (label) => {
    const normalized = String(label || '').toLowerCase();

    if (normalized.includes('previous') || normalized.includes('laquo')) {
        return 'Prev';
    }

    if (normalized.includes('next') || normalized.includes('raquo')) {
        return 'Next';
    }

    return label;
};

export default function Dashboard({ counts, bookings, filters = {} }) {
    const todayIso = useMemo(() => jakartaTodayIso(), []);
    const currentStatus = filters.status || '';
    const currentDate = filters.date || '';

    const activeDateObj = useMemo(
        () => parseIsoDate(currentDate || todayIso),
        [currentDate, todayIso],
    );

    const [viewMonth, setViewMonth] = useState({
        year: activeDateObj.getFullYear(),
        month: activeDateObj.getMonth(),
    });
    const [selectedBookingId, setSelectedBookingId] = useState(null);

    const selectedBooking = useMemo(
        () =>
            bookings.data.find((b) => b.id === selectedBookingId) || null,
        [bookings.data, selectedBookingId],
    );

    useEffect(() => {
        setViewMonth({
            year: activeDateObj.getFullYear(),
            month: activeDateObj.getMonth(),
        });
    }, [activeDateObj]);

    const updateFilter = (changes) => {
        router.get(
            route('admin.dashboard'),
            { status: currentStatus, date: currentDate, ...changes },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleCalendarPick = (iso) => {
        updateFilter({ date: currentDate === iso ? '' : iso });
    };

    const shiftMonth = (delta) => {
        setViewMonth((prev) => {
            const next = new Date(prev.year, prev.month + delta, 1);
            return { year: next.getFullYear(), month: next.getMonth() };
        });
    };

    const calendarCells = useMemo(
        () => buildCalendarCells(viewMonth.year, viewMonth.month),
        [viewMonth],
    );

    const kpis = [
        {
            label: 'Menunggu persetujuan',
            value: counts.pending,
            hint: 'Perlu segera diperiksa admin',
            tone: 'amber',
        },
        {
            label: 'Disetujui mendatang',
            value: counts.upcoming,
            hint: 'Jadwal terkonfirmasi aktif',
            tone: 'emerald',
        },
        {
            label: 'Jadwal hari ini',
            value: counts.today,
            hint: 'Penggunaan ruang hari ini',
            tone: 'white',
        },
    ];

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard admin" />

            <div
                className={`admin-master-shell admin-master-page${selectedBooking ? ' is-modal-open' : ''}`}
            >
                {/* Center Main Area */}
                <div className="admin-master-center">
                    <PageTitle
                        title="Dashboard"
                        text="Pantau statistik peminjaman serta periksa seluruh pengajuan ruangan secara langsung."
                    />

                    <div className="admin-kpi-grid">
                        {kpis.map((item) => (
                            <div className="admin-kpi-card" key={item.label}>
                                <div className="admin-kpi-top">
                                    <span className="admin-kpi-label">
                                        {item.label}
                                    </span>
                                    <span
                                        className={`admin-kpi-dot admin-kpi-dot--${item.tone}`}
                                    />
                                </div>
                                <strong className="admin-kpi-value">
                                    {item.value}
                                </strong>
                                <span className="admin-kpi-hint">
                                    {item.hint}
                                </span>
                            </div>
                        ))}
                    </div>

                    <section className="glass mt-6 p-6">
                        <div className="admin-section-head flex-wrap">
                            <h2>Daftar pengajuan</h2>

                            <div className="flex flex-wrap items-center gap-3">
                                <GlideSelect
                                    options={STATUS_OPTIONS}
                                    value={currentStatus}
                                    onChange={(status) =>
                                        updateFilter({ status })
                                    }
                                    ariaLabel="Filter status pengajuan"
                                    showTags
                                    accentColor="#f5f5f5"
                                    surfaceColor="#1a1a1a"
                                    highlightColor="#2e2e2e"
                                    textColor="#f5f5f5"
                                    size="lg"
                                    radius={10}
                                    menuWidth={210}
                                    placement="bottom"
                                    align="right"
                                    popDuration={180}
                                    glideDuration={220}
                                    rememberPosition
                                />

                                {(currentStatus || currentDate) && (
                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={() =>
                                            updateFilter({
                                                status: '',
                                                date: '',
                                            })
                                        }
                                    >
                                        Reset filter
                                    </button>
                                )}
                            </div>
                        </div>

                        {bookings.data.length ? (
                            <>
                                <BookingTable
                                    items={bookings.data}
                                    admin
                                    onView={(b) => setSelectedBookingId(b.id)}
                                />
                                {bookings.last_page > 1 && (
                                    <div className="mt-5 flex justify-end gap-2">
                                        {bookings.links.map((l, i) => (
                                            <Link
                                                key={i}
                                                preserveScroll
                                                className={
                                                    'btn ' +
                                                    (l.active
                                                        ? 'btn-soft'
                                                        : 'btn-light') +
                                                    (l.url
                                                        ? ''
                                                        : ' pointer-events-none opacity-40')
                                                }
                                                href={l.url || '#'}
                                            >
                                                {formatPaginationLabel(l.label)}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <Empty title="Tidak ada pengajuan pada filter ini" />
                        )}
                    </section>
                </div>

                {/* Right Docked Sidebar Bar: Calendar & Quick Shortcuts */}
                <aside className="admin-master-rightbar admin-dash-rightbar">
                    <section className="admin-right-card rk-calendar-card">
                        <div className="rk-cal-head">
                            <h2>
                                {formatMonthTitle(
                                    viewMonth.year,
                                    viewMonth.month,
                                )}
                            </h2>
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
                                const isSelected = cell.iso === currentDate;
                                const isToday = cell.iso === todayIso;
                                return (
                                    <button
                                        key={cell.iso}
                                        type="button"
                                        onClick={() =>
                                            handleCalendarPick(cell.iso)
                                        }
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
                                onClick={() =>
                                    updateFilter({ date: todayIso })
                                }
                            >
                                Hari ini
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    updateFilter({
                                        date: addDaysIso(todayIso, 1),
                                    })
                                }
                            >
                                Besok
                            </button>
                        </div>

                        {currentDate && (
                            <button
                                type="button"
                                className="admin-cal-clear-btn"
                                onClick={() => updateFilter({ date: '' })}
                            >
                                Tampilkan semua tanggal
                            </button>
                        )}
                    </section>

                    <section className="admin-right-card">
                        <span className="admin-panel-eyebrow">
                            Filter aktif
                        </span>
                        <p className="admin-dash-date-label">
                            {currentDate
                                ? formatLongDate(currentDate)
                                : 'Semua tanggal'}
                        </p>
                        <p className="muted mt-1 text-xs">
                            Klik tanggal di kalender untuk menyaring daftar
                            pengajuan pada hari tertentu.
                        </p>

                        <Link
                            href={route('admin.schedule', {
                                date: currentDate || todayIso,
                            })}
                            className="btn btn-soft mt-4 w-full"
                        >
                            Lihat jadwal harian →
                        </Link>
                    </section>
                </aside>
            </div>

            <BookingDetailModal
                booking={selectedBooking}
                onClose={() => setSelectedBookingId(null)}
            />
        </AuthenticatedLayout>
    );
}

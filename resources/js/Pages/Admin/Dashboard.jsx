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

function AnimatedNumber({ value, duration = 680 }) {
    const target = Number(value) || 0;
    const [display, setDisplay] = useState(0);

    useEffect(() => {
        let frameId;
        const start = performance.now();

        const tick = (now) => {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(target * eased));

            if (progress < 1) {
                frameId = requestAnimationFrame(tick);
            }
        };

        frameId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frameId);
    }, [target, duration]);

    return <>{display}</>;
}

const handleCardGlowMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
        '--mx',
        `${event.clientX - rect.left}px`,
    );
    event.currentTarget.style.setProperty(
        '--my',
        `${event.clientY - rect.top}px`,
    );
};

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

export default function Dashboard({
    counts,
    analytics = {},
    bookings,
    filters = {},
}) {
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
        () => bookings.data.find((b) => b.id === selectedBookingId) || null,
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

    const dailyTrend = analytics.daily_trend || [];
    const maxTrend = Math.max(1, ...dailyTrend.map((d) => d.count));
    const breakdown = analytics.status_breakdown || {
        approved: 0,
        pending: 0,
        other: 0,
        total: 0,
    };
    const totalSafe = Math.max(1, breakdown.total);
    const approvedPct = Math.round((breakdown.approved / totalSafe) * 100);
    const pendingPct = Math.round((breakdown.pending / totalSafe) * 100);
    const otherPct = Math.max(0, 100 - approvedPct - pendingPct);
    const topRooms = analytics.top_rooms || [];
    const maxRoomCount = Math.max(1, ...topRooms.map((r) => r.count));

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
                            <div
                                className="admin-kpi-card admin-glow-card"
                                key={item.label}
                                onMouseMove={handleCardGlowMove}
                            >
                                <div className="admin-kpi-top">
                                    <span className="admin-kpi-label">
                                        {item.label}
                                    </span>
                                    <span
                                        className={`admin-kpi-dot admin-kpi-dot--${item.tone}`}
                                    />
                                </div>
                                <strong className="admin-kpi-value">
                                    <AnimatedNumber value={item.value} />
                                </strong>
                                <span className="admin-kpi-hint">
                                    {item.hint}
                                </span>
                            </div>
                        ))}
                    </div>

                    <section
                        className="glass admin-glow-card mt-6 p-6"
                        onMouseMove={handleCardGlowMove}
                    >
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

                {/* Right Docked Sidebar Bar: Calendar + Analytics Widgets */}
                <aside className="admin-master-rightbar admin-dash-rightbar">
                    <div className="admin-dash-rightbar-top">
                        <div className="admin-dash-rightbar-head">
                            <span className="admin-panel-eyebrow">
                                Ringkasan cepat
                            </span>
                            <h2>Kalender &amp; Analitik</h2>
                        </div>

                        <section
                            className="admin-right-card admin-glow-card rk-calendar-card"
                            onMouseMove={handleCardGlowMove}
                        >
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
                    </div>

                    {/* Widget 1: 7-Day Trend Bar Chart */}
                    <section
                        className="admin-right-card admin-glow-card"
                        onMouseMove={handleCardGlowMove}
                    >
                        <div className="admin-widget-head">
                            <span className="admin-panel-eyebrow">
                                Tren 7 hari terakhir
                            </span>
                            <span className="admin-widget-total">
                                <AnimatedNumber
                                    value={dailyTrend.reduce(
                                        (sum, d) => sum + d.count,
                                        0,
                                    )}
                                />{' '}
                                masuk
                            </span>
                        </div>

                        <div className="admin-trend-bars">
                            {dailyTrend.map((day, idx) => {
                                const heightPct = day.count
                                    ? Math.max(
                                          18,
                                          Math.round(
                                              (day.count / maxTrend) * 100,
                                          ),
                                      )
                                    : 8;

                                return (
                                    <div
                                        key={day.date}
                                        className="admin-trend-col"
                                        title={`${day.label} (${day.date}): ${day.count} pengajuan`}
                                    >
                                        <span className="admin-trend-val">
                                            {day.count > 0 ? day.count : ''}
                                        </span>
                                        <div className="admin-trend-track">
                                            <span
                                                className={`admin-trend-fill${day.count > 0 ? ' has-value' : ''}`}
                                                style={{
                                                    height: `${heightPct}%`,
                                                    animationDelay: `${idx * 55}ms`,
                                                }}
                                            />
                                        </div>
                                        <span className="admin-trend-day">
                                            {day.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Widget 2: Status Proportion Bar */}
                    <section
                        className="admin-right-card admin-glow-card"
                        onMouseMove={handleCardGlowMove}
                    >
                        <div className="admin-widget-head">
                            <span className="admin-panel-eyebrow">
                                Proporsi status
                            </span>
                            <span className="admin-widget-total">
                                <AnimatedNumber value={breakdown.total} /> total
                            </span>
                        </div>

                        <div className="admin-status-strip">
                            {breakdown.total > 0 ? (
                                <>
                                    {approvedPct > 0 && (
                                        <span
                                            className="admin-strip-seg admin-strip-seg--approved"
                                            style={{ width: `${approvedPct}%` }}
                                        />
                                    )}
                                    {pendingPct > 0 && (
                                        <span
                                            className="admin-strip-seg admin-strip-seg--pending"
                                            style={{ width: `${pendingPct}%` }}
                                        />
                                    )}
                                    {otherPct > 0 && (
                                        <span
                                            className="admin-strip-seg admin-strip-seg--other"
                                            style={{ width: `${otherPct}%` }}
                                        />
                                    )}
                                </>
                            ) : (
                                <span
                                    className="admin-strip-seg admin-strip-seg--other"
                                    style={{ width: '100%' }}
                                />
                            )}
                        </div>

                        <div className="admin-status-legend">
                            <div>
                                <span className="rk-dot rk-dot--approved" />
                                <span>Disetujui</span>
                                <strong>{breakdown.approved}</strong>
                            </div>
                            <div>
                                <span className="rk-dot rk-dot--pending" />
                                <span>Menunggu</span>
                                <strong>{breakdown.pending}</strong>
                            </div>
                            <div>
                                <span className="admin-dot-muted" />
                                <span>Lainnya</span>
                                <strong>{breakdown.other}</strong>
                            </div>
                        </div>
                    </section>

                    {/* Widget 3: Top 3 Rooms */}
                    <section
                        className="admin-right-card admin-glow-card"
                        onMouseMove={handleCardGlowMove}
                    >
                        <div className="admin-widget-head">
                            <span className="admin-panel-eyebrow">
                                Ruangan terpopuler
                            </span>
                            <Link
                                href={route('admin.schedule', {
                                    date: currentDate || todayIso,
                                })}
                                className="admin-link-subtle text-xs"
                            >
                                Jadwal →
                            </Link>
                        </div>

                        {topRooms.length ? (
                            <div className="admin-top-rooms">
                                {topRooms.map((item) => (
                                    <div
                                        key={`${item.building}-${item.name}`}
                                        className="admin-top-room-row"
                                    >
                                        <div className="admin-top-room-meta">
                                            <span className="truncate font-medium text-white">
                                                {item.name}
                                            </span>
                                            <span className="admin-top-room-count">
                                                {item.count}x
                                            </span>
                                        </div>
                                        <div className="admin-top-room-track">
                                            <span
                                                className="admin-top-room-fill"
                                                style={{
                                                    width: `${Math.round((item.count / maxRoomCount) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="muted mt-2 text-xs">
                                Belum ada riwayat peminjaman ruangan.
                            </p>
                        )}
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

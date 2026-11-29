import '@/../css/room-availability.css';
import BookingDetailModal from '@/Components/BookingDetailModal';
import GlideSelect from '@/Components/GlideSelect';
import { StatusBadge } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

const START_HOUR = 5;
const END_HOUR = 22;
const HOUR_HEIGHT = 78;
const TOTAL_HOURS = END_HOUR - START_HOUR;
const HOURS = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);
const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function ChevronLeftIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
        </svg>
    );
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
    if (!hhmm) return START_HOUR * 60;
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

/**
 * Assign side-by-side columns for overlapping bookings so multiple rooms
 * booked at the same hour never cover each other on the timeline.
 */
const layoutTimelineBookings = (items) => {
    const minStart = START_HOUR * 60;
    const maxEnd = END_HOUR * 60;

    const prepared = items
        .map((item) => {
            const rawStart = toMinutes(item.start_time);
            const rawEnd = toMinutes(item.end_time);
            const clampedStart = Math.max(minStart, Math.min(maxEnd - 15, rawStart));
            const clampedEnd = Math.max(clampedStart + 30, Math.min(maxEnd, rawEnd));

            return {
                ...item,
                startMin: clampedStart,
                endMin: clampedEnd,
            };
        })
        .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

    const groups = [];
    let currentGroup = [];
    let currentGroupEnd = -1;

    prepared.forEach((item) => {
        if (!currentGroup.length || item.startMin < currentGroupEnd) {
            currentGroup.push(item);
            currentGroupEnd = Math.max(currentGroupEnd, item.endMin);
        } else {
            groups.push(currentGroup);
            currentGroup = [item];
            currentGroupEnd = item.endMin;
        }
    });
    if (currentGroup.length) {
        groups.push(currentGroup);
    }

    const laidOut = [];
    groups.forEach((group) => {
        const colEnds = [];
        const assigned = group.map((item) => {
            let col = colEnds.findIndex((end) => end <= item.startMin);
            if (col === -1) {
                col = colEnds.length;
                colEnds.push(item.endMin);
            } else {
                colEnds[col] = item.endMin;
            }
            return { ...item, col };
        });

        const colCount = Math.max(1, colEnds.length);
        assigned.forEach((item) => {
            const top = ((item.startMin - minStart) / 60) * HOUR_HEIGHT;
            const height = Math.max(
                ((item.endMin - item.startMin) / 60) * HOUR_HEIGHT,
                68,
            );
            laidOut.push({
                ...item,
                top,
                height,
                colCount,
            });
        });
    });

    return laidOut;
};

export default function Schedule({
    bookings = [],
    date,
    building,
    room,
    buildings = [],
}) {
    const todayIso = useMemo(() => jakartaTodayIso(), []);
    const selectedDateObj = useMemo(() => parseIsoDate(date), [date]);

    const [viewMonth, setViewMonth] = useState({
        year: selectedDateObj.getFullYear(),
        month: selectedDateObj.getMonth(),
    });
    const [selectedBookingId, setSelectedBookingId] = useState(null);

    const selectedBooking = useMemo(
        () => bookings.find((b) => b.id === selectedBookingId) || null,
        [bookings, selectedBookingId],
    );

    useEffect(() => {
        setViewMonth({
            year: selectedDateObj.getFullYear(),
            month: selectedDateObj.getMonth(),
        });
    }, [selectedDateObj]);

    const navigate = (changes) => {
        router.get(
            route('admin.schedule'),
            {
                date,
                building: building || '',
                room: room || '',
                ...changes,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const selectDate = (nextIso) => {
        navigate({ date: nextIso });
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

    const selectedBuildingObj = useMemo(
        () => buildings.find((b) => String(b.id) === String(building)) || null,
        [buildings, building],
    );

    const availableRooms = useMemo(() => {
        if (selectedBuildingObj) {
            return selectedBuildingObj.rooms || [];
        }
        return buildings.flatMap((b) =>
            (b.rooms || []).map((r) => ({ ...r, building_name: b.name })),
        );
    }, [buildings, selectedBuildingObj]);

    const selectedRoomObj = useMemo(
        () => availableRooms.find((r) => String(r.id) === String(room)) || null,
        [availableRooms, room],
    );

    const buildingOptions = useMemo(
        () => [
            { value: '', label: 'Semua gedung', tag: 'Semua' },
            ...buildings.map((b) => ({
                value: String(b.id),
                label: b.name,
                tag: `${b.rooms?.length || 0} ruang`,
            })),
        ],
        [buildings],
    );

    const roomOptions = useMemo(
        () => [
            { value: '', label: 'Semua ruangan', tag: 'Semua' },
            ...availableRooms.map((r) => ({
                value: String(r.id),
                label: r.name,
                tag: r.building_name || selectedBuildingObj?.name || 'Ruang',
            })),
        ],
        [availableRooms, selectedBuildingObj],
    );

    const laidOutBookings = useMemo(
        () => layoutTimelineBookings(bookings),
        [bookings],
    );

    const approvedCount = useMemo(
        () => bookings.filter((b) => b.status === 'approved').length,
        [bookings],
    );
    const pendingCount = useMemo(
        () => bookings.filter((b) => b.status === 'pending').length,
        [bookings],
    );

    const scopeLabel = selectedRoomObj
        ? `${selectedRoomObj.name} • ${selectedBuildingObj?.name || selectedRoomObj.building_name || ''}`
        : selectedBuildingObj
          ? `Gedung ${selectedBuildingObj.name} • Semua ruangan`
          : 'Semua gedung & ruangan';

    return (
        <AuthenticatedLayout>
            <Head title="Jadwal" />

            <div
                className={`admin-schedule-shell admin-master-page${selectedBooking ? ' is-modal-open' : ''}`}
            >
                {/* Center Main Area: 05:00 - 22:00 Hourly Timeline */}
                <div className="admin-schedule-center">
                    <div className="admin-schedule-head">
                        <div>
                            <h1 className="title-lg">Jadwal seluruh ruang</h1>
                            <p className="muted mt-1 text-sm">{scopeLabel}</p>
                        </div>
                        <span className="admin-schedule-hours-pill">
                            Jam operasional 05.00 – 22.00 WIB
                        </span>
                    </div>

                    <section
                        className="admin-timeline-card admin-glow-card"
                        onMouseMove={handleCardGlowMove}
                    >
                        <div className="admin-timeline-head">
                            <div className="admin-timeline-date-nav">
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
                                <div className="admin-timeline-date-text">
                                    <h2>{formatLongDate(date)}</h2>
                                    <span className="rk-timeline-hint">
                                        Klik kartu jadwal untuk membuka detail
                                        pengajuan
                                    </span>
                                </div>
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

                            <div className="admin-timeline-room-filter">
                                <GlideSelect
                                    options={roomOptions}
                                    value={room ? String(room) : ''}
                                    onChange={(val) => navigate({ room: val })}
                                    ariaLabel="Filter ruangan"
                                    showTags
                                    accentColor="#f5f5f5"
                                    surfaceColor="#1a1a1a"
                                    highlightColor="#2e2e2e"
                                    textColor="#f5f5f5"
                                    size="md"
                                    radius={10}
                                    menuWidth={240}
                                    placement="bottom"
                                    align="right"
                                    popDuration={180}
                                    glideDuration={220}
                                    rememberPosition
                                />
                            </div>
                        </div>

                        {!bookings.length && (
                            <div className="rk-timeline-empty-banner">
                                <span>
                                    Tidak ada jadwal aktif pada tanggal dan
                                    filter ini.
                                </span>
                            </div>
                        )}

                        <div className="admin-timeline-scroll">
                            <div className="rk-timeline-body">
                                <div
                                    className="rk-timeline-hours"
                                    aria-hidden="true"
                                >
                                    {HOURS.map((hour) => (
                                        <div
                                            key={hour}
                                            className="admin-timeline-hour-label"
                                        >
                                            {String(hour).padStart(2, '0')}:00
                                        </div>
                                    ))}
                                    <div className="admin-timeline-hour-label admin-timeline-hour-label--end">
                                        22:00
                                    </div>
                                </div>

                                <div
                                    className="rk-timeline-canvas"
                                    style={{
                                        height: `${TOTAL_HOURS * HOUR_HEIGHT}px`,
                                    }}
                                >
                                    {HOURS.map((hour) => (
                                        <div
                                            key={hour}
                                            className="admin-timeline-slot-row"
                                        />
                                    ))}

                                    {laidOutBookings.map((item) => {
                                        const widthPct = 100 / item.colCount;
                                        const leftPct = item.col * widthPct;

                                        return (
                                            <button
                                                type="button"
                                                key={item.id}
                                                onClick={() =>
                                                    setSelectedBookingId(
                                                        item.id,
                                                    )
                                                }
                                                className={`rk-booking-block admin-booking-block rk-booking-block--${item.status}`}
                                                style={{
                                                    top: `${item.top + 5}px`,
                                                    height: `${Math.max(item.height - 10, 62)}px`,
                                                    left: `calc(${leftPct}% + 10px)`,
                                                    width: `calc(${widthPct}% - 20px)`,
                                                    right: 'auto',
                                                }}
                                            >
                                                <span
                                                    className="rk-booking-pin"
                                                    aria-hidden="true"
                                                />
                                                <span
                                                    className="rk-booking-stem"
                                                    aria-hidden="true"
                                                />

                                                <div className="rk-booking-top">
                                                    <div className="min-w-0">
                                                        <p className="rk-booking-event truncate">
                                                            {item.event_name}
                                                        </p>
                                                        <p className="rk-booking-org truncate">
                                                            {item.room.name} •{' '}
                                                            {
                                                                item.room
                                                                    .building
                                                                    .name
                                                            }
                                                        </p>
                                                    </div>
                                                    <div className="rk-booking-meta">
                                                        <span className="rk-booking-time-pill">
                                                            {item.start_time}–
                                                            {item.end_time} WIB
                                                        </span>
                                                        <StatusBadge
                                                            status={item.status}
                                                        />
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right Docked Sidebar Bar: Full-Width Building Dropdown, Calendar & Summary */}
                <aside className="admin-schedule-rightbar">
                    <div className="admin-full-select">
                        <GlideSelect
                            options={buildingOptions}
                            value={building ? String(building) : ''}
                            onChange={(val) =>
                                navigate({ building: val, room: '' })
                            }
                            ariaLabel="Pilih gedung"
                            showTags
                            accentColor="#f5f5f5"
                            surfaceColor="#18181a"
                            highlightColor="#2c2c30"
                            textColor="#f5f5f5"
                            size="lg"
                            radius={16}
                            menuWidth={336}
                            placement="bottom"
                            align="left"
                            popDuration={180}
                            glideDuration={220}
                            rememberPosition
                        />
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
                        className="admin-right-card admin-glow-card rk-summary-card"
                        onMouseMove={handleCardGlowMove}
                    >
                        <div className="admin-schedule-stats">
                            <div className="rk-summary-stat">
                                <span>Total aktif</span>
                                <strong>{bookings.length}</strong>
                            </div>
                            <div className="rk-summary-stat">
                                <span>Disetujui</span>
                                <strong>{approvedCount}</strong>
                            </div>
                            <div className="rk-summary-stat">
                                <span>Menunggu</span>
                                <strong>{pendingCount}</strong>
                            </div>
                        </div>

                        <div className="rk-summary-legend">
                            <div>
                                <span className="rk-dot rk-dot--approved" />
                                Disetujui (slot terkunci)
                            </div>
                            <div>
                                <span className="rk-dot rk-dot--pending" />
                                Menunggu persetujuan admin
                            </div>
                        </div>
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

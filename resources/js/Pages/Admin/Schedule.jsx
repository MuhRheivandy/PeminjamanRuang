import GlideSelect from '@/Components/GlideSelect';
import { Empty, PageTitle, StatusBadge } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';

export default function Schedule({ bookings, date, building, buildings }) {
    const go = (changes) =>
        router.get(
            route('admin.schedule'),
            { date, building, ...changes },
            { preserveState: true, preserveScroll: true },
        );

    const buildingOptions = [
        { value: '', label: 'Semua gedung', tag: 'Semua' },
        ...buildings.map((b) => ({
            value: String(b.id),
            label: b.name,
            tag: 'Gedung',
        })),
    ];

    return (
        <AuthenticatedLayout>
            <Head title="Jadwal" />
            <PageTitle
                eyebrow="Operasional"
                title="Jadwal seluruh ruang"
                text="Lihat interval aktif lintas gedung tanpa membuka data pribadi pemohon."
            />

            <div className="glass p-6">
                <div className="mb-5 flex flex-wrap items-center gap-3">
                    <input
                        className="input !w-auto"
                        type="date"
                        value={date}
                        onChange={(e) => go({ date: e.target.value })}
                    />

                    <GlideSelect
                        options={buildingOptions}
                        value={building ? String(building) : ''}
                        onChange={(val) => go({ building: val })}
                        ariaLabel="Filter gedung"
                        showTags
                        accentColor="#f5f5f5"
                        surfaceColor="#1a1a1a"
                        highlightColor="#2e2e2e"
                        textColor="#f5f5f5"
                        size="lg"
                        radius={10}
                        menuWidth={220}
                        placement="bottom"
                        align="left"
                        popDuration={180}
                        glideDuration={220}
                        rememberPosition
                    />
                </div>

                {bookings.length ? (
                    <div className="space-y-3">
                        {bookings.map((b) => (
                            <div className="admin-schedule-item" key={b.id}>
                                <div className="admin-schedule-time">
                                    {new Date(b.starts_at).toLocaleTimeString(
                                        'id-ID',
                                        {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            timeZone: 'Asia/Jakarta',
                                        },
                                    )}
                                    –
                                    {new Date(b.ends_at).toLocaleTimeString(
                                        'id-ID',
                                        {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            timeZone: 'Asia/Jakarta',
                                        },
                                    )}{' '}
                                    WIB
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="font-medium text-white">
                                        {b.event_name}
                                    </div>
                                    <small className="muted">
                                        {b.room.name} • {b.room.building.name} •{' '}
                                        {b.organizer_name}
                                    </small>
                                </div>
                                <StatusBadge status={b.status} />
                            </div>
                        ))}
                    </div>
                ) : (
                    <Empty
                        title="Tidak ada jadwal aktif"
                        text="Pilih tanggal atau gedung lain."
                    />
                )}
            </div>
        </AuthenticatedLayout>
    );
}

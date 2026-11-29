import GlideSelect from '@/Components/GlideSelect';
import { BookingTable, Empty, PageTitle } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';

const STATUS_OPTIONS = [
    { value: '', label: 'Semua', tag: 'Semua' },
    { value: 'pending', label: 'Menunggu', tag: 'Proses' },
    { value: 'approved', label: 'Disetujui', tag: 'Aktif' },
    { value: 'rejected', label: 'Ditolak', tag: 'Admin' },
    { value: 'cancelled', label: 'Dibatalkan', tag: 'Batal' },
    { value: 'expired', label: 'Kedaluwarsa', tag: 'Lewat' },
];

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

export default function Index({ bookings, filters }) {
    const currentStatus = filters.status || '';

    const handleStatusChange = (status) => {
        router.get(
            route('bookings.index'),
            { status },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengajuan Saya" />
            <PageTitle
                eyebrow="Riwayat"
                title="Pengajuan Saya"
                text="Pantau status, alasan pemeriksaan, dan surat persetujuan."
                action={
                    <Link
                        className="btn btn-primary"
                        href={route('buildings.index')}
                    >
                        Ajukan baru
                    </Link>
                }
            />
            <div
                className="glass rk-edge-glow p-5"
                onMouseMove={handleEdgeGlowMove}
                onMouseLeave={handleEdgeGlowLeave}
            >
                <div className="relative z-30 mb-5 flex items-center gap-3">
                    <GlideSelect
                        options={STATUS_OPTIONS}
                        value={currentStatus}
                        onChange={handleStatusChange}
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
                        align="left"
                        popDuration={180}
                        glideDuration={220}
                        rememberPosition
                    />
                </div>
                {bookings.data.length ? (
                    <>
                        <BookingTable items={bookings.data} />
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
                    <Empty title="Belum ada pengajuan" />
                )}
            </div>
        </AuthenticatedLayout>
    );
}

import GlideSelect from '@/Components/GlideSelect';
import { BookingTable, Empty, PageTitle } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';

const STATUS_OPTIONS = [
    { value: '', label: 'Semua status', tag: 'Semua' },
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

export default function Bookings({ bookings, filters }) {
    const currentStatus = filters.status || '';
    const currentDate = filters.date || '';

    const updateFilter = (changes) => {
        router.get(
            route('admin.bookings.index'),
            { status: currentStatus, date: currentDate, ...changes },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengajuan masuk" />
            <PageTitle
                eyebrow="Inbox admin"
                title="Pengajuan masuk"
                text="Filter daftar lalu buka detail untuk memeriksa data pemohon dan tanda tangan."
            />

            <div className="glass p-6">
                <div className="mb-5 flex flex-wrap items-center gap-3">
                    <GlideSelect
                        options={STATUS_OPTIONS}
                        value={currentStatus}
                        onChange={(status) => updateFilter({ status })}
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

                    <input
                        className="input !w-auto"
                        type="date"
                        value={currentDate}
                        onChange={(e) => updateFilter({ date: e.target.value })}
                    />

                    {(currentStatus || currentDate) && (
                        <button
                            type="button"
                            className="btn btn-light"
                            onClick={() =>
                                updateFilter({ status: '', date: '' })
                            }
                        >
                            Reset filter
                        </button>
                    )}
                </div>

                {bookings.data.length ? (
                    <>
                        <BookingTable items={bookings.data} admin />
                        <div className="mt-5 flex justify-end gap-2">
                            {bookings.links.map((l, i) => (
                                <Link
                                    key={i}
                                    preserveScroll
                                    className={
                                        'btn ' +
                                        (l.active ? 'btn-soft' : 'btn-light') +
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
                    </>
                ) : (
                    <Empty title="Tidak ada pengajuan pada filter ini" />
                )}
            </div>
        </AuthenticatedLayout>
    );
}

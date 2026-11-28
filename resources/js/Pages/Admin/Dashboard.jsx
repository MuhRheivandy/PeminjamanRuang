import { BookingTable, Empty, PageTitle } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';

export default function Dashboard({ counts, pending }) {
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
            <Head title="Ringkasan admin" />
            <PageTitle
                eyebrow="Panel pengelola"
                title="Ringkasan hari ini"
                text="Periksa permohonan tertua dan pantau beban jadwal seluruh gedung."
                action={
                    <Link
                        className="btn btn-primary"
                        href={route('admin.bookings.index')}
                    >
                        Buka inbox
                    </Link>
                }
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
                        <span className="admin-kpi-hint">{item.hint}</span>
                    </div>
                ))}
            </div>

            <section className="glass mt-6 p-6">
                <div className="admin-section-head">
                    <h2>Pending terlama</h2>
                    <Link
                        className="admin-link-subtle"
                        href={route('admin.bookings.index', {
                            status: 'pending',
                        })}
                    >
                        Lihat semua →
                    </Link>
                </div>

                {pending.length ? (
                    <BookingTable items={pending} admin />
                ) : (
                    <Empty title="Tidak ada permohonan menunggu" />
                )}
            </section>
        </AuthenticatedLayout>
    );
}

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ReflectiveCard from '@/Components/buildings/ReflectiveCard';
import { Head } from '@inertiajs/react';

const STEPS = [
    'Pilih gedung lalu ruang yang sesuai dengan kapasitas dan kebutuhan kegiatan.',
    'Periksa jadwal harian, tentukan tanggal, serta pilih waktu mulai dan selesai dengan interval 30 menit.',
    'Lengkapi data kegiatan, identitas pemohon, pernyataan penggunaan ruang, dan tanda tangan digital.',
    'Pantau status pengajuan pada menu Riwayat. Surat persetujuan PDF otomatis tersedia saat disetujui.',
];

const RULES = [
    'Jam operasional peminjaman ruang berlaku pukul 05.00–22.00 WIB.',
    'Pengajuan peminjaman wajib dilakukan minimal H-1 sebelum tanggal kegiatan (tanggal hari ini dan yang sudah lewat tidak dapat dipilih).',
    'Durasi peminjaman minimal 30 menit dan tidak boleh melewati hari kegiatan yang sama.',
    'Slot jadwal baru akan ditahan setelah formulir pengajuan yang valid berhasil dikirim.',
    'Status pending berwarna amber, disetujui berwarna hijau, dan setiap status selalu disertai label teks.',
    'Edit atau pembatalan pengajuan oleh peminjam hanya dapat dilakukan selama status masih pending dan acara belum dimulai.',
    'Pengajuan pending yang melewati batas waktu tanpa persetujuan akan kedaluwarsa otomatis agar slot dapat dipakai kembali.',
];

export default function Guide() {
    return (
        <AuthenticatedLayout>
            <Head title="Petunjuk" />
            <header className="guide-heading">
                <div className="eyebrow">Panduan</div>
                <h1>Cara meminjam ruang</h1>
                <p>Baca langkah dan aturan dasar sebelum mengirim pengajuan peminjaman ruang.</p>
            </header>
            <div className="rk-guide-grid">
                <section className="rk-guide-card-wrap">
                    <ReflectiveCard
                        className="rk-guide-card"
                        width="100%"
                        height="100%"
                        theme="dark"
                        webcam={false}
                        tint="#ffffff"
                        metalness={1}
                        roughness={0.3}
                        blurStrength={6}
                        shine={1}
                        glare={0.5}
                        grayscale={1}
                        warp={0.6}
                        warpScale={1}
                        bevel={3}
                        tiltStrength={8}
                        radius={24}
                        enableTilt
                        intro={false}
                    >
                        <div className="rk-guide-header">
                            <span>RuangKampus</span>
                            <span>4 langkah</span>
                        </div>
                        <div className="rk-guide-intro">
                            <span className="rk-guide-eyebrow">ALUR PENGAJUAN</span>
                            <h2>Empat langkah</h2>
                            <p>Ikuti urutan berikut dari pemilihan ruang hingga surat persetujuan terbit.</p>
                        </div>
                        <ol className="rk-guide-steps">
                            {STEPS.map((step, index) => (
                                <li className="rk-guide-step" key={step}>
                                    <span className="rk-guide-step-num">{index + 1}</span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                        <div className="rk-guide-footer">
                            <span>01 / 02</span>
                            <span>Semua jadwal dalam WIB</span>
                        </div>
                    </ReflectiveCard>
                </section>

                <section className="rk-guide-card-wrap">
                    <ReflectiveCard
                        className="rk-guide-card"
                        width="100%"
                        height="100%"
                        theme="dark"
                        webcam={false}
                        tint="#ffffff"
                        metalness={1}
                        roughness={0.3}
                        blurStrength={6}
                        shine={1}
                        glare={0.5}
                        grayscale={1}
                        warp={0.6}
                        warpScale={1}
                        bevel={3}
                        tiltStrength={8}
                        radius={24}
                        enableTilt
                        intro={false}
                    >
                        <div className="rk-guide-header">
                            <span>RuangKampus</span>
                            <span>{RULES.length} ketentuan</span>
                        </div>
                        <div className="rk-guide-intro">
                            <span className="rk-guide-eyebrow">KETENTUAN</span>
                            <h2>Aturan penting</h2>
                            <p>Pastikan rencana kegiatan Anda mematuhi ketentuan jadwal dan status pengajuan berikut.</p>
                        </div>
                        <ol className="rk-guide-steps">
                            {RULES.map((rule, index) => (
                                <li className="rk-guide-step" key={rule}>
                                    <span className="rk-guide-step-num">
                                        {index + 1}
                                    </span>
                                    <span>{rule}</span>
                                </li>
                            ))}
                        </ol>
                        <div className="rk-guide-footer">
                            <span>02 / 02</span>
                            <span>Surat PDF tersedia saat disetujui</span>
                        </div>
                    </ReflectiveCard>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}

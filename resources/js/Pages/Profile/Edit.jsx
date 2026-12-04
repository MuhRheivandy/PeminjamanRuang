import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageTitle } from '@/Components/UI';
import { Head, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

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

function getInitials(name = '') {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (!parts.length) {
        return 'U';
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function Edit(props) {
    const { auth } = usePage().props;
    const user = auth.user;
    const [activeModal, setActiveModal] = useState(null);
    const [notice, setNotice] = useState('');

    const isProfileComplete = Boolean(
        user.identity_number?.trim() && user.phone?.trim(),
    );

    useEffect(() => {
        if (!activeModal) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setActiveModal(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeModal]);

    useEffect(() => {
        if (!notice) {
            return undefined;
        }

        const timer = window.setTimeout(() => setNotice(''), 4000);
        return () => window.clearTimeout(timer);
    }, [notice]);

    const handleSaved = (message) => {
        setActiveModal(null);
        setNotice(message);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Profil" />

            <div
                className={`rk-profile-page${activeModal ? ' is-modal-open' : ''}`}
            >
                <PageTitle
                    eyebrow="Akun"
                    title="Profil Anda"
                    text="Kelola identitas pemohon dan keamanan akun sebelum mengirim pengajuan ruangan."
                />

                {notice && (
                    <div className="rk-profile-notice" role="status">
                        <span className="rk-profile-notice-dot" />
                        <span>{notice}</span>
                    </div>
                )}

                <section className="rk-profile-hero">
                    <div className="rk-profile-identity">
                        <div className="rk-profile-avatar" aria-hidden="true">
                            {getInitials(user.name)}
                        </div>
                        <div className="rk-profile-identity-meta">
                            <div className="rk-profile-name-row">
                                <h2>{user.name}</h2>
                                <span className="rk-profile-role-pill">
                                    {user.role === 'admin'
                                        ? 'Admin'
                                        : 'Peminjam'}
                                </span>
                            </div>
                            <p className="rk-profile-email">{user.email}</p>
                            <div className="rk-profile-status-row">
                                <span
                                    className={`rk-profile-status-pill${
                                        isProfileComplete
                                            ? ' is-complete'
                                            : ' is-incomplete'
                                    }`}
                                >
                                    <span className="rk-profile-status-dot" />
                                    {isProfileComplete
                                        ? 'Identitas pemohon lengkap'
                                        : 'Lengkapi NIM / NIP & nomor kontak'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="rk-profile-hero-actions">
                        <button
                            type="button"
                            className="rk-profile-btn rk-profile-btn--primary"
                            onClick={() => setActiveModal('profile')}
                        >
                            Edit profil
                        </button>
                        <button
                            type="button"
                            className="rk-profile-btn rk-profile-btn--secondary"
                            onClick={() => setActiveModal('password')}
                        >
                            Ubah kata sandi
                        </button>
                    </div>
                </section>

                <div className="rk-profile-grid">
                    <section className="rk-profile-card">
                        <div className="rk-profile-card-head">
                            <div>
                                <span className="rk-profile-card-eyebrow">
                                    DATA PEMOHON
                                </span>
                                <h3>Informasi profil</h3>
                            </div>
                            <button
                                type="button"
                                className="rk-profile-inline-btn"
                                onClick={() => setActiveModal('profile')}
                            >
                                Ubah
                            </button>
                        </div>

                        <p className="rk-profile-card-desc">
                            Data ini otomatis mengisi formulir pengajuan ruang
                            dan tersimpan pada surat persetujuan.
                        </p>

                        <dl className="rk-profile-list">
                            <div className="rk-profile-list-item">
                                <dt>Nama lengkap</dt>
                                <dd>{user.name || '—'}</dd>
                            </div>
                            <div className="rk-profile-list-item">
                                <dt>Email</dt>
                                <dd>{user.email || '—'}</dd>
                            </div>
                            <div className="rk-profile-list-item">
                                <dt>NIM / NIP</dt>
                                <dd
                                    className={
                                        user.identity_number
                                            ? ''
                                            : 'is-empty'
                                    }
                                >
                                    {user.identity_number || 'Belum diisi'}
                                </dd>
                            </div>
                            <div className="rk-profile-list-item">
                                <dt>Nomor kontak</dt>
                                <dd className={user.phone ? '' : 'is-empty'}>
                                    {user.phone || 'Belum diisi'}
                                </dd>
                            </div>
                        </dl>
                    </section>

                    <section className="rk-profile-card">
                        <div className="rk-profile-card-head">
                            <div>
                                <span className="rk-profile-card-eyebrow">
                                    KEAMANAN
                                </span>
                                <h3>Kata sandi akun</h3>
                            </div>
                            <button
                                type="button"
                                className="rk-profile-inline-btn"
                                onClick={() => setActiveModal('password')}
                            >
                                Perbarui
                            </button>
                        </div>

                        <p className="rk-profile-card-desc">
                            Gunakan kata sandi yang kuat dan unik agar akun serta
                            riwayat pengajuan ruangan Anda tetap terlindungi.
                        </p>

                        <div className="rk-profile-security-box">
                            <div className="rk-profile-security-row">
                                <span>Status kata sandi</span>
                                <span className="rk-profile-security-badge">
                                    Aktif
                                </span>
                            </div>
                            <div className="rk-profile-security-row">
                                <span>Akses masuk</span>
                                <span>{user.email}</span>
                            </div>
                            <div className="rk-profile-security-row">
                                <span>Rekomendasi</span>
                                <span>Minimal 8 karakter kombinasi</span>
                            </div>
                        </div>
                    </section>
                </div>

                {user.role !== 'admin' && (
                    <section className="rk-profile-card rk-profile-card--danger">
                        <div className="rk-profile-danger-row">
                            <div>
                                <span className="rk-profile-card-eyebrow rk-profile-card-eyebrow--danger">
                                    ZONA BERBAHAYA
                                </span>
                                <h3>Hapus akun secara permanen</h3>
                                <p className="rk-profile-card-desc">
                                    Menghapus akun akan menghilangkan akses masuk
                                    dan data profil Anda dari RuangKampus. Anda
                                    wajib memasukkan kata sandi untuk konfirmasi.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-profile-btn rk-profile-btn--danger"
                                onClick={() => setActiveModal('delete')}
                            >
                                Hapus akun
                            </button>
                        </div>
                    </section>
                )}
            </div>

            {activeModal === 'profile' && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-profile-modal-title"
                    data-grid-scan-ignore
                    onClick={() => setActiveModal(null)}
                >
                    <div
                        className="rk-popup-card"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    INFORMASI PROFIL
                                </span>
                                <h2 id="rk-profile-modal-title">
                                    Perbarui data pemohon
                                </h2>
                                <p>
                                    Data ini akan menjadi prefill otomatis saat
                                    mengajukan peminjaman ruang.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={() => setActiveModal(null)}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <UpdateProfileInformationForm
                            {...props}
                            onCancel={() => setActiveModal(null)}
                            onSuccess={() =>
                                handleSaved('Informasi profil berhasil diperbarui.')
                            }
                        />
                    </div>
                </div>
            )}

            {activeModal === 'password' && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-password-modal-title"
                    data-grid-scan-ignore
                    onClick={() => setActiveModal(null)}
                >
                    <div
                        className="rk-popup-card rk-popup-card--compact"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    KEAMANAN AKUN
                                </span>
                                <h2 id="rk-password-modal-title">
                                    Ubah kata sandi
                                </h2>
                                <p>
                                    Masukkan kata sandi saat ini lalu buat kata
                                    sandi baru yang kuat.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={() => setActiveModal(null)}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <UpdatePasswordForm
                            onCancel={() => setActiveModal(null)}
                            onSuccess={() =>
                                handleSaved('Kata sandi berhasil diperbarui.')
                            }
                        />
                    </div>
                </div>
            )}

            {activeModal === 'delete' && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-delete-modal-title"
                    data-grid-scan-ignore
                    onClick={() => setActiveModal(null)}
                >
                    <div
                        className="rk-popup-card rk-popup-card--compact"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow rk-profile-card-eyebrow--danger">
                                    HAPUS AKUN
                                </span>
                                <h2 id="rk-delete-modal-title">
                                    Konfirmasi hapus akun
                                </h2>
                                <p>
                                    Masukkan kata sandi akun Anda untuk
                                    menghapus akun secara permanen.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={() => setActiveModal(null)}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <DeleteUserForm
                            onCancel={() => setActiveModal(null)}
                        />
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

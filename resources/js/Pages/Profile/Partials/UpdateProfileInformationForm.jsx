import { useForm, usePage } from '@inertiajs/react';

export default function UpdateProfileInformationForm({
    className = '',
    onCancel,
    onSuccess,
}) {
    const user = usePage().props.auth.user;
    const form = useForm({
        name: user.name || '',
        email: user.email || '',
        identity_number: user.identity_number || '',
        phone: user.phone || '',
    });

    const handleSubmit = (event) => {
        event.preventDefault();

        form.patch(route('profile.update'), {
            preserveScroll: true,
            onSuccess: () => {
                if (onSuccess) {
                    onSuccess();
                }
            },
        });
    };

    return (
        <form onSubmit={handleSubmit} className={`rk-popup-form ${className}`}>
            <div className="rk-popup-grid">
                <div className="rk-popup-field">
                    <label htmlFor="profile-name">Nama lengkap</label>
                    <input
                        id="profile-name"
                        type="text"
                        className="rk-popup-input"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        placeholder="Masukkan nama lengkap"
                        autoComplete="name"
                    />
                    {form.errors.name && (
                        <p className="rk-popup-error">{form.errors.name}</p>
                    )}
                </div>

                <div className="rk-popup-field">
                    <label htmlFor="profile-email">Email</label>
                    <input
                        id="profile-email"
                        type="email"
                        className="rk-popup-input"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        placeholder="nama@kampus.ac.id"
                        autoComplete="username"
                    />
                    {form.errors.email && (
                        <p className="rk-popup-error">{form.errors.email}</p>
                    )}
                </div>

                <div className="rk-popup-field">
                    <label htmlFor="profile-identity">NIM / NIP</label>
                    <input
                        id="profile-identity"
                        type="text"
                        className="rk-popup-input"
                        value={form.data.identity_number}
                        onChange={(e) =>
                            form.setData('identity_number', e.target.value)
                        }
                        placeholder="Contoh: 1202210001"
                    />
                    {form.errors.identity_number && (
                        <p className="rk-popup-error">
                            {form.errors.identity_number}
                        </p>
                    )}
                </div>

                <div className="rk-popup-field">
                    <label htmlFor="profile-phone">Nomor kontak</label>
                    <input
                        id="profile-phone"
                        type="tel"
                        className="rk-popup-input"
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                        placeholder="Contoh: 081234567890"
                        autoComplete="tel"
                    />
                    {form.errors.phone && (
                        <p className="rk-popup-error">{form.errors.phone}</p>
                    )}
                </div>
            </div>

            <div className="rk-popup-actions">
                {onCancel && (
                    <button
                        type="button"
                        className="rk-profile-btn rk-profile-btn--secondary"
                        onClick={onCancel}
                        disabled={form.processing}
                    >
                        Batal
                    </button>
                )}
                <button
                    type="submit"
                    className="rk-profile-btn rk-profile-btn--primary"
                    disabled={form.processing}
                >
                    {form.processing ? 'Menyimpan...' : 'Simpan profil'}
                </button>
            </div>
        </form>
    );
}

import PasswordToggle from '@/Components/PasswordToggle';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

export default function DeleteUserForm({ className = '', onCancel }) {
    const passwordInput = useRef();
    const [showPassword, setShowPassword] = useState(false);

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
    } = useForm({
        password: '',
    });

    const deleteUser = (event) => {
        event.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onError: () => {
                reset('password');
                passwordInput.current?.focus();
            },
            onFinish: () => reset('password'),
        });
    };

    return (
        <form onSubmit={deleteUser} className={`rk-popup-form ${className}`}>
            <div className="rk-popup-stack">
                <div className="rk-delete-warning">
                    <strong>Tindakan ini tidak dapat dibatalkan.</strong>
                    <span>
                        Seluruh data profil dan riwayat pengajuan non-aktif Anda
                        akan dihapus permanen. Pastikan tidak ada pengajuan
                        ruangan yang masih aktif sebelum melanjutkan.
                    </span>
                </div>

                <div className="rk-popup-field">
                    <label htmlFor="delete_account_password">
                        Konfirmasi kata sandi
                    </label>
                    <div className="rk-popup-password-wrap">
                        <input
                            id="delete_account_password"
                            ref={passwordInput}
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            onChange={(event) =>
                                setData('password', event.target.value)
                            }
                            className="rk-popup-input rk-popup-input--password"
                            autoComplete="current-password"
                            placeholder="Masukkan kata sandi akun Anda"
                            autoFocus
                        />
                        <PasswordToggle
                            visible={showPassword}
                            onToggle={() => setShowPassword((prev) => !prev)}
                        />
                    </div>
                    {errors.password && (
                        <p className="rk-popup-error" role="alert">
                            {errors.password}
                        </p>
                    )}
                </div>
            </div>

            <div className="rk-popup-actions">
                <button
                    type="button"
                    className="rk-profile-btn rk-profile-btn--secondary"
                    onClick={onCancel}
                    disabled={processing}
                >
                    Batal
                </button>
                <button
                    type="submit"
                    className="rk-profile-btn rk-profile-btn--danger"
                    disabled={processing || !data.password}
                >
                    {processing ? 'Menghapus akun…' : 'Hapus akun permanen'}
                </button>
            </div>
        </form>
    );
}

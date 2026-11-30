import PasswordToggle from '@/Components/PasswordToggle';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

export default function UpdatePasswordForm({
    className = '',
    onCancel,
    onSuccess,
}) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const { data, setData, errors, put, reset, processing } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (event) => {
        event.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                if (onSuccess) {
                    onSuccess();
                }
            },
            onError: (formErrors) => {
                if (formErrors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (formErrors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <form
            onSubmit={updatePassword}
            className={`rk-popup-form ${className}`}
        >
            <div className="rk-popup-stack">
                <div className="rk-popup-field">
                    <label htmlFor="current_password">
                        Kata sandi saat ini
                    </label>
                    <div className="rk-popup-password-wrap">
                        <input
                            id="current_password"
                            ref={currentPasswordInput}
                            value={data.current_password}
                            onChange={(e) =>
                                setData('current_password', e.target.value)
                            }
                            type={showCurrent ? 'text' : 'password'}
                            className="rk-popup-input rk-popup-input--password"
                            autoComplete="current-password"
                            placeholder="Masukkan kata sandi saat ini"
                        />
                        <PasswordToggle
                            visible={showCurrent}
                            onToggle={() => setShowCurrent((prev) => !prev)}
                        />
                    </div>
                    {errors.current_password && (
                        <p className="rk-popup-error">
                            {errors.current_password}
                        </p>
                    )}
                </div>

                <div className="rk-popup-field">
                    <label htmlFor="password">Kata sandi baru</label>
                    <div className="rk-popup-password-wrap">
                        <input
                            id="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) =>
                                setData('password', e.target.value)
                            }
                            type={showNew ? 'text' : 'password'}
                            className="rk-popup-input rk-popup-input--password"
                            autoComplete="new-password"
                            placeholder="Min. 8 karakter (huruf, angka, simbol)"
                        />
                        <PasswordToggle
                            visible={showNew}
                            onToggle={() => setShowNew((prev) => !prev)}
                        />
                    </div>
                    <div className="pw-rules" aria-live="polite">
                        {[
                            ['8+ karakter', data.password.length >= 8],
                            ['Huruf', /[A-Za-z]/.test(data.password)],
                            ['Angka', /\d/.test(data.password)],
                            ['Simbol', /[^A-Za-z0-9]/.test(data.password)],
                        ].map(([label, ok]) => (
                            <span
                                key={label}
                                className={`pw-rule${ok ? ' is-ok' : ''}`}
                            >
                                {ok ? '✓' : '•'} {label}
                            </span>
                        ))}
                    </div>
                    {errors.password && (
                        <p className="rk-popup-error">{errors.password}</p>
                    )}
                </div>

                <div className="rk-popup-field">
                    <label htmlFor="password_confirmation">
                        Konfirmasi kata sandi baru
                    </label>
                    <div className="rk-popup-password-wrap">
                        <input
                            id="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) =>
                                setData('password_confirmation', e.target.value)
                            }
                            type={showConfirm ? 'text' : 'password'}
                            className="rk-popup-input rk-popup-input--password"
                            autoComplete="new-password"
                            placeholder="Ulangi kata sandi baru"
                        />
                        <PasswordToggle
                            visible={showConfirm}
                            onToggle={() => setShowConfirm((prev) => !prev)}
                        />
                    </div>
                    {errors.password_confirmation && (
                        <p className="rk-popup-error">
                            {errors.password_confirmation}
                        </p>
                    )}
                </div>
            </div>

            <div className="rk-popup-actions">
                {onCancel && (
                    <button
                        type="button"
                        className="rk-profile-btn rk-profile-btn--secondary"
                        onClick={onCancel}
                        disabled={processing}
                    >
                        Batal
                    </button>
                )}
                <button
                    type="submit"
                    className="rk-profile-btn rk-profile-btn--primary"
                    disabled={processing}
                >
                    {processing ? 'Menyimpan...' : 'Simpan kata sandi'}
                </button>
            </div>
        </form>
    );
}

import { Field } from '@/Components/UI';
import PasswordToggle from '@/Components/PasswordToggle';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Register() {
    const [visiblePasswords, setVisiblePasswords] = useState({
        password: false,
        confirmation: false,
    });
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout variant="register">
            <Head title="Daftar" />

            <div className="auth-heading">
                <span className="auth-kicker">Akun peminjam</span>
                <h1>Buat akun</h1>
                <p>Daftar menggunakan akun Google (@gmail.com) untuk mulai mengajukan ruang.</p>
            </div>

            <form className="auth-form auth-form-register" onSubmit={submit}>
                <Field label="Nama lengkap" error={errors.name}>
                    <input
                        className="auth-input"
                        autoComplete="name"
                        value={data.name}
                        onChange={(event) => setData('name', event.target.value)}
                        placeholder="Nama lengkap"
                        autoFocus
                    />
                </Field>

                <Field label="Email Google (@gmail.com)" error={errors.email}>
                    <input
                        className="auth-input"
                        type="email"
                        autoComplete="username"
                        value={data.email}
                        onChange={(event) => setData('email', event.target.value)}
                        placeholder="nama@gmail.com"
                    />
                </Field>

                <Field label="Kata sandi" error={errors.password}>
                    <div className="auth-input-wrap">
                        <input
                            className="auth-input"
                            type={visiblePasswords.password ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={data.password}
                            onChange={(event) =>
                                setData('password', event.target.value)
                            }
                            placeholder="Min. 8 karakter (huruf, angka, simbol)"
                        />
                        <PasswordToggle
                            visible={visiblePasswords.password}
                            onToggle={() =>
                                setVisiblePasswords((current) => ({
                                    ...current,
                                    password: !current.password,
                                }))
                            }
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
                </Field>

                <Field
                    label="Konfirmasi kata sandi"
                    error={errors.password_confirmation}
                >
                    <div className="auth-input-wrap">
                        <input
                            className="auth-input"
                            type={
                                visiblePasswords.confirmation
                                    ? 'text'
                                    : 'password'
                            }
                            autoComplete="new-password"
                            value={data.password_confirmation}
                            onChange={(event) =>
                                setData(
                                    'password_confirmation',
                                    event.target.value,
                                )
                            }
                            placeholder="Ulangi kata sandi"
                        />
                        <PasswordToggle
                            visible={visiblePasswords.confirmation}
                            onToggle={() =>
                                setVisiblePasswords((current) => ({
                                    ...current,
                                    confirmation: !current.confirmation,
                                }))
                            }
                        />
                    </div>
                </Field>

                <button
                    disabled={processing}
                    className="auth-submit"
                    type="submit"
                >
                    {processing ? 'Membuat akun…' : 'Daftar'}
                </button>
            </form>

            <div className="auth-divider" aria-hidden="true">
                <span>atau</span>
            </div>

            <a
                href={route('auth.google.redirect', { mode: 'register' })}
                className="auth-google-btn"
            >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.24 1.25-.95 2.3-2.02 3.01l3.27 2.54c1.9-1.75 3-4.33 3-7.39 0-.71-.06-1.4-.18-2.06H12z"
                    />
                    <path
                        fill="#34A853"
                        d="M12 22c2.7 0 4.96-.9 6.62-2.44l-3.27-2.54c-.9.61-2.05.97-3.35.97-2.58 0-4.76-1.74-5.54-4.08H3.08v2.62A9.99 9.99 0 0012 22z"
                    />
                    <path
                        fill="#FBBC05"
                        d="M6.46 13.91a5.98 5.98 0 010-3.82V7.47H3.08a9.99 9.99 0 000 9.06l3.38-2.62z"
                    />
                    <path
                        fill="#4285F4"
                        d="M12 6.01c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.01 14.69 2 12 2A9.99 9.99 0 003.08 7.47l3.38 2.62C7.24 7.75 9.42 6.01 12 6.01z"
                    />
                </svg>
                <span>Daftar dengan Google</span>
            </a>

            <p className="auth-switch">
                Sudah punya akun? <Link href={route('login')}>Masuk</Link>
            </p>
        </GuestLayout>
    );
}

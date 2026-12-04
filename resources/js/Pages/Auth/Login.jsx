import { Field } from '@/Components/UI';
import PasswordToggle from '@/Components/PasswordToggle';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Login({ status, canResetPassword }) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout variant="login">
            <Head title="Masuk" />

            <div className="auth-heading">
                <span className="auth-kicker">Akses RuangKampus</span>
                <h1>Selamat datang</h1>
                <p>Masuk dengan akun Google Anda atau kredensial admin.</p>
            </div>

            {status && <div className="auth-status">{status}</div>}

            <form className="auth-form" onSubmit={submit}>
                <Field label="Email" error={errors.email}>
                    <input
                        className="auth-input"
                        type="email"
                        autoComplete="username"
                        value={data.email}
                        onChange={(event) => setData('email', event.target.value)}
                        placeholder="nama@email.com"
                        autoFocus
                    />
                </Field>

                <Field label="Kata sandi" error={errors.password}>
                    <div className="auth-input-wrap">
                        <input
                            className="auth-input"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={data.password}
                            onChange={(event) =>
                                setData('password', event.target.value)
                            }
                            placeholder="Masukkan kata sandi"
                        />
                        <PasswordToggle
                            visible={showPassword}
                            onToggle={() =>
                                setShowPassword((visible) => !visible)
                            }
                        />
                    </div>
                </Field>

                <div className="auth-options">
                    <label className="auth-check">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(event) =>
                                setData('remember', event.target.checked)
                            }
                        />
                        <span>Ingat saya</span>
                    </label>

                    {canResetPassword && (
                        <Link href={route('password.request')}>
                            Lupa kata sandi?
                        </Link>
                    )}
                </div>

                <button
                    disabled={processing}
                    className="auth-submit"
                    type="submit"
                >
                    {processing ? 'Memproses…' : 'Masuk'}
                </button>
            </form>

            <div className="auth-divider" aria-hidden="true">
                <span>atau</span>
            </div>

            <a
                href={route('auth.google.redirect', { mode: 'login' })}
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
                <span>Masuk dengan Google</span>
            </a>

            <p className="auth-switch">
                Belum punya akun?{' '}
                <Link href={route('register')}>Daftar</Link>
            </p>
        </GuestLayout>
    );
}

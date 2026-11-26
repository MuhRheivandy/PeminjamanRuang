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
                <p>Masuk untuk melanjutkan peminjaman ruang.</p>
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

            <p className="auth-switch">
                Belum punya akun?{' '}
                <Link href={route('register')}>Daftar</Link>
            </p>
        </GuestLayout>
    );
}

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
                <p>Daftar untuk mulai mengajukan ruang.</p>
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

                <Field label="Email" error={errors.email}>
                    <input
                        className="auth-input"
                        type="email"
                        autoComplete="username"
                        value={data.email}
                        onChange={(event) => setData('email', event.target.value)}
                        placeholder="nama@email.com"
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
                            placeholder="Minimal 8 karakter"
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

            <p className="auth-switch">
                Sudah punya akun? <Link href={route('login')}>Masuk</Link>
            </p>
        </GuestLayout>
    );
}

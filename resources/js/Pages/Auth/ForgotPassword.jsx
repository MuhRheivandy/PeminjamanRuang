import PasswordToggle from '@/Components/PasswordToggle';
import { Field } from '@/Components/UI';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const STEPS = [
    { key: 'email', number: 1, label: 'Email' },
    { key: 'otp', number: 2, label: 'Kode OTP' },
    { key: 'reset', number: 3, label: 'Sandi Baru' },
];

export default function ForgotPassword({
    step = 'email',
    email = '',
    resendAvailableIn = 0,
    status = null,
}) {
    const activeIndex = Math.max(
        0,
        STEPS.findIndex((item) => item.key === step),
    );

    return (
        <GuestLayout variant="login">
            <Head title="Atur Ulang Kata Sandi" />

            <nav className="otp-stepper" aria-label="Langkah atur ulang kata sandi">
                {STEPS.map((item, index) => {
                    const isDone = index < activeIndex;
                    const isActive = index === activeIndex;

                    return (
                        <div
                            key={item.key}
                            className={`otp-step${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
                        >
                            <span className="otp-step-dot" aria-hidden="true">
                                {isDone ? (
                                    <svg
                                        viewBox="0 0 16 16"
                                        width="12"
                                        height="12"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                                    </svg>
                                ) : (
                                    item.number
                                )}
                            </span>
                            <span className="otp-step-label">{item.label}</span>
                            {index < STEPS.length - 1 && (
                                <span
                                    className={`otp-step-line${isDone ? ' is-done' : ''}`}
                                    aria-hidden="true"
                                />
                            )}
                        </div>
                    );
                })}
            </nav>

            {status && (
                <div className="auth-status otp-status-banner" role="status">
                    {status}
                </div>
            )}

            <div key={step} className="otp-stage-panel">
                {step === 'email' && <EmailStep initialEmail={email} />}
                {step === 'otp' && (
                    <OtpStep
                        email={email}
                        initialCooldown={resendAvailableIn}
                    />
                )}
                {step === 'reset' && <ResetStep email={email} />}
            </div>

            <p className="auth-switch">
                Ingat kata sandi Anda?{' '}
                <Link href={route('login')}>Kembali ke Masuk</Link>
            </p>
        </GuestLayout>
    );
}

function EmailStep({ initialEmail }) {
    const { data, setData, post, processing, errors } = useForm({
        email: initialEmail || '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('password.email'));
    };

    return (
        <>
            <div className="auth-heading">
                <span className="auth-kicker">Pemulihan akun</span>
                <h1>Lupa kata sandi?</h1>
                <p>
                    Masukkan email akun Anda untuk menerima kode OTP 6 digit.
                </p>
            </div>

            <form className="auth-form" onSubmit={submit}>
                <Field label="Email terdaftar" error={errors.email}>
                    <input
                        className="auth-input"
                        type="email"
                        autoComplete="username"
                        value={data.email}
                        onChange={(event) =>
                            setData('email', event.target.value)
                        }
                        placeholder="nama@email.com"
                        autoFocus
                    />
                </Field>

                <button
                    disabled={processing}
                    className="auth-submit"
                    type="submit"
                >
                    {processing ? 'Mengirim kode OTP…' : 'Kirim kode OTP'}
                </button>
            </form>
        </>
    );
}

function OtpStep({ email, initialCooldown }) {
    const [digits, setDigits] = useState(['', '', '', '', '', '']);
    const [cooldown, setCooldown] = useState(initialCooldown);
    const [resending, setResending] = useState(false);
    const [resendError, setResendError] = useState('');
    const [shakeKey, setShakeKey] = useState(0);
    const inputRefs = useRef([]);

    const { setData, post, processing, errors, clearErrors } = useForm({
        code: '',
    });

    useEffect(() => {
        setCooldown(initialCooldown);
    }, [initialCooldown]);

    useEffect(() => {
        if (cooldown <= 0) {
            return undefined;
        }

        const timer = window.setInterval(() => {
            setCooldown((current) => (current > 1 ? current - 1 : 0));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [cooldown]);

    useEffect(() => {
        inputRefs.current[0]?.focus();
    }, []);

    useEffect(() => {
        if (errors.code) {
            setShakeKey((current) => current + 1);
        }
    }, [errors.code]);

    const updateDigits = (nextDigits) => {
        setDigits(nextDigits);
        setData('code', nextDigits.join(''));
        if (errors.code) {
            clearErrors('code');
        }
    };

    const handleDigitChange = (index, rawValue) => {
        const cleaned = rawValue.replace(/\D/g, '');

        if (!cleaned) {
            const next = [...digits];
            next[index] = '';
            updateDigits(next);

            return;
        }

        if (cleaned.length > 1) {
            const next = [...digits];
            cleaned
                .slice(0, 6 - index)
                .split('')
                .forEach((char, offset) => {
                    next[index + offset] = char;
                });
            updateDigits(next);
            const focusIndex = Math.min(5, index + cleaned.length);
            inputRefs.current[focusIndex]?.focus();

            return;
        }

        const next = [...digits];
        next[index] = cleaned;
        updateDigits(next);

        if (index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index, event) => {
        if (event.key === 'Backspace') {
            if (digits[index]) {
                const next = [...digits];
                next[index] = '';
                updateDigits(next);
            } else if (index > 0) {
                const next = [...digits];
                next[index - 1] = '';
                updateDigits(next);
                inputRefs.current[index - 1]?.focus();
            }
            event.preventDefault();
        } else if (event.key === 'ArrowLeft' && index > 0) {
            inputRefs.current[index - 1]?.focus();
            event.preventDefault();
        } else if (event.key === 'ArrowRight' && index < 5) {
            inputRefs.current[index + 1]?.focus();
            event.preventDefault();
        }
    };

    const handlePaste = (event) => {
        event.preventDefault();
        const pasted = event.clipboardData
            .getData('text')
            .replace(/\D/g, '')
            .slice(0, 6);

        if (!pasted) {
            return;
        }

        const next = ['', '', '', '', '', ''];
        pasted.split('').forEach((char, idx) => {
            next[idx] = char;
        });
        updateDigits(next);

        const targetIndex = Math.min(5, pasted.length);
        inputRefs.current[targetIndex]?.focus();
    };

    const submit = (event) => {
        event.preventDefault();
        post(route('password.otp.verify'), {
            preserveScroll: true,
        });
    };

    const resendOtp = () => {
        if (cooldown > 0 || resending) {
            return;
        }

        setResending(true);
        setResendError('');

        router.post(
            route('password.email'),
            { email },
            {
                preserveScroll: true,
                onSuccess: () => {
                    updateDigits(['', '', '', '', '', '']);
                    setCooldown(60);
                    inputRefs.current[0]?.focus();
                },
                onError: (errs) => {
                    setResendError(errs.email || 'Gagal mengirim ulang kode.');
                },
                onFinish: () => setResending(false),
            },
        );
    };

    const changeEmail = () => {
        router.post(route('password.otp.change-email'));
    };

    const isComplete = digits.every((digit) => digit !== '');

    return (
        <>
            <div className="auth-heading">
                <span className="auth-kicker">Verifikasi 6 digit</span>
                <h1>Masukkan kode OTP</h1>
                <p>Kami telah mengirimkan kode verifikasi ke email Anda.</p>
            </div>

            <div className="otp-email-chip">
                <span className="otp-email-text" title={email}>
                    {email}
                </span>
                <button
                    type="button"
                    className="otp-email-change"
                    onClick={changeEmail}
                >
                    Ganti
                </button>
            </div>

            <form className="auth-form otp-form" onSubmit={submit}>
                <div
                    key={shakeKey}
                    className={`otp-grid${errors.code ? ' is-error' : ''}`}
                    role="group"
                    aria-label="Kode OTP 6 digit"
                    onPaste={handlePaste}
                >
                    {digits.map((digit, index) => (
                        <input
                            key={index}
                            ref={(el) => {
                                inputRefs.current[index] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete={
                                index === 0 ? 'one-time-code' : 'off'
                            }
                            maxLength={6}
                            value={digit}
                            aria-label={`Digit OTP ke-${index + 1}`}
                            className={`otp-digit${digit ? ' is-filled' : ''}`}
                            onChange={(event) =>
                                handleDigitChange(index, event.target.value)
                            }
                            onKeyDown={(event) => handleKeyDown(index, event)}
                            onFocus={(event) => event.target.select()}
                        />
                    ))}
                </div>

                {errors.code && (
                    <p className="error otp-error" role="alert">
                        {errors.code}
                    </p>
                )}

                {resendError && (
                    <p className="error otp-error" role="alert">
                        {resendError}
                    </p>
                )}

                <button
                    disabled={processing || !isComplete}
                    className="auth-submit"
                    type="submit"
                >
                    {processing ? 'Memverifikasi kode…' : 'Verifikasi kode OTP'}
                </button>

                <div className="otp-resend-row">
                    <span>Belum menerima kode?</span>
                    {cooldown > 0 ? (
                        <span className="otp-countdown">
                            Kirim ulang dalam {cooldown} dtk
                        </span>
                    ) : (
                        <button
                            type="button"
                            className="otp-resend-btn"
                            onClick={resendOtp}
                            disabled={resending}
                        >
                            {resending ? 'Mengirim…' : 'Kirim ulang kode'}
                        </button>
                    )}
                </div>
            </form>
        </>
    );
}

function ResetStep({ email }) {
    const [visiblePasswords, setVisiblePasswords] = useState({
        password: false,
        confirmation: false,
    });
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('password.otp.reset'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <>
            <div className="auth-heading">
                <span className="otp-verified-pill">✓ Email terverifikasi</span>
                <h1>Buat kata sandi baru</h1>
                <p>Atur kata sandi baru untuk akun {email}.</p>
            </div>

            <form className="auth-form auth-form-register" onSubmit={submit}>
                <Field label="Kata sandi baru" error={errors.password}>
                    <div className="auth-input-wrap">
                        <input
                            className="auth-input"
                            type={
                                visiblePasswords.password ? 'text' : 'password'
                            }
                            autoComplete="new-password"
                            value={data.password}
                            onChange={(event) =>
                                setData('password', event.target.value)
                            }
                            placeholder="Min. 8 karakter (huruf, angka, simbol)"
                            autoFocus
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
                    label="Konfirmasi kata sandi baru"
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
                            placeholder="Ulangi kata sandi baru"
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
                    {processing ? 'Menyimpan…' : 'Simpan kata sandi baru'}
                </button>
            </form>
        </>
    );
}

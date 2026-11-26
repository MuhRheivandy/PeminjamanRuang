export default function PasswordToggle({ visible, onToggle }) {
    return (
        <button
            type="button"
            className="auth-password-toggle"
            onClick={onToggle}
            aria-label={
                visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
            }
            aria-pressed={visible}
        >
            <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                aria-hidden="true"
            >
                {visible ? (
                    <>
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.7a2 2 0 002.7 2.7" />
                        <path d="M9.9 4.2A10.8 10.8 0 0112 4c5.5 0 9 5.2 9 5.2a14.4 14.4 0 01-2.6 3.1M6.6 6.6C4.4 8 3 10.1 3 10.1S6.5 16 12 16c1.2 0 2.3-.3 3.3-.7" />
                    </>
                ) : (
                    <>
                        <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" />
                        <circle cx="12" cy="12" r="2.5" />
                    </>
                )}
            </svg>
        </button>
    );
}

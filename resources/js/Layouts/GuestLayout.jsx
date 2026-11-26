import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

const backgrounds = {
    login: '/images/auth/bglogin.png',
    register: '/images/auth/bgregister.png',
};

export default function GuestLayout({ children, variant = 'login' }) {
    const shellRef = useRef(null);
    const cardRef = useRef(null);

    useEffect(() => {
        const shell = shellRef.current;

        const removeStartListener = router.on('start', () => {
            shell?.classList.add('auth-shell-leaving');
        });
        const removeFinishListener = router.on('finish', () => {
            shell?.classList.remove('auth-shell-leaving');
        });

        return () => {
            removeStartListener();
            removeFinishListener();
        };
    }, []);

    const moveCardGlow = (event) => {
        if (event.pointerType === 'touch') {
            return;
        }

        const card = cardRef.current;
        const bounds = card.getBoundingClientRect();

        card.style.setProperty('--card-glow-x', `${event.clientX - bounds.left}px`);
        card.style.setProperty('--card-glow-y', `${event.clientY - bounds.top}px`);
        card.dataset.glowing = '';
    };

    const hideCardGlow = () => {
        if (cardRef.current) {
            delete cardRef.current.dataset.glowing;
        }
    };

    return (
        <div
            ref={shellRef}
            className={`auth-shell auth-shell-${variant}`}
        >
            <div
                className="auth-background"
                style={{ backgroundImage: `url(${backgrounds[variant]})` }}
                aria-hidden="true"
            />
            <div className="auth-vignette" aria-hidden="true" />

            <div className="auth-brand" aria-label="RuangKampus">
                <span className="auth-brand-mark">R</span>
                <span>RuangKampus</span>
            </div>

            <main className="auth-stage">
                <section
                    ref={cardRef}
                    className="auth-glass"
                    onPointerEnter={moveCardGlow}
                    onPointerMove={moveCardGlow}
                    onPointerLeave={hideCardGlow}
                >
                    <span className="auth-glass-glow" aria-hidden="true" />
                    {children}
                </section>
            </main>
        </div>
    );
}

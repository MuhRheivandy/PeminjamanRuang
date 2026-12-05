import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const backgrounds = {
    login: '/images/auth/bglogin.png',
    register: '/images/auth/bgregister.png',
};

const TEAM_MEMBERS = [
    {
        name: 'Muhammad Rheivandy',
        nim: '103012430032',
        initials: 'MR',
    },
    {
        name: 'Gusti Arif Fadhilah',
        nim: '103012430059',
        initials: 'GA',
    },
    {
        name: 'Azzumardi Azzra',
        nim: '103012400396',
        initials: 'AA',
    },
    {
        name: 'Mochamad Raffi Sidiq Awaludin',
        nim: '103012400059',
        initials: 'MR',
    },
];

function TeamMemberCard({ member, index }) {
    const cardRef = useRef(null);

    const handlePointerMove = (event) => {
        if (event.pointerType === 'touch') {
            return;
        }

        const card = cardRef.current;
        if (!card) {
            return;
        }

        const bounds = card.getBoundingClientRect();
        card.style.setProperty('--member-glow-x', `${event.clientX - bounds.left}px`);
        card.style.setProperty('--member-glow-y', `${event.clientY - bounds.top}px`);
        card.dataset.glowing = '';
    };

    const handlePointerLeave = () => {
        if (cardRef.current) {
            delete cardRef.current.dataset.glowing;
        }
    };

    return (
        <article
            ref={cardRef}
            className="auth-team-card"
            style={{ '--card-delay': `${index * 65}ms` }}
            onPointerEnter={handlePointerMove}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
        >
            <span className="auth-team-card-glow" aria-hidden="true" />
            <div className="auth-team-card-top">
                <span className="auth-team-avatar" aria-hidden="true">
                    {member.initials}
                </span>
                <span className="auth-team-index">
                    {String(index + 1).padStart(2, '0')}
                </span>
            </div>
            <div className="auth-team-card-body">
                <h3>{member.name}</h3>
                <div className="auth-team-nim">
                    <span className="auth-team-nim-label">NIM</span>
                    <span className="auth-team-nim-value">{member.nim}</span>
                </div>
            </div>
        </article>
    );
}

export default function GuestLayout({ children, variant = 'login' }) {
    const shellRef = useRef(null);
    const cardRef = useRef(null);
    const [teamOpen, setTeamOpen] = useState(false);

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

    useEffect(() => {
        if (!teamOpen) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setTeamOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [teamOpen]);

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
            className={`auth-shell auth-shell-${variant}${teamOpen ? ' is-team-open' : ''}`}
        >
            <div
                className="auth-background"
                style={{ backgroundImage: `url(${backgrounds[variant]})` }}
                aria-hidden="true"
            />
            <div className="auth-vignette" aria-hidden="true" />

            <button
                type="button"
                className="auth-brand auth-brand--interactive"
                aria-label="Lihat tim pengembang RuangKampus"
                aria-expanded={teamOpen}
                onClick={() => setTeamOpen(true)}
            >
                <span className="auth-brand-mark">R</span>
                <span>RuangKampus</span>
            </button>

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

            {teamOpen && (
                <div
                    className="auth-team-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="auth-team-title"
                    onClick={() => setTeamOpen(false)}
                >
                    <div
                        className="auth-team-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="auth-team-head">
                            <div>
                                <span className="auth-kicker">
                                    Tim pengembang
                                </span>
                                <h2 id="auth-team-title">RuangKampus</h2>
                                <p>
                                    Anggota pengembang sistem peminjaman ruangan
                                    kampus.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="auth-team-close"
                                aria-label="Tutup"
                                onClick={() => setTeamOpen(false)}
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    width="15"
                                    height="15"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M6 6l12 12M18 6L6 18" />
                                </svg>
                            </button>
                        </div>

                        <div className="auth-team-grid">
                            {TEAM_MEMBERS.map((member, index) => (
                                <TeamMemberCard
                                    key={member.nim}
                                    member={member}
                                    index={index}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

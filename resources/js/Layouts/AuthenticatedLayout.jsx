import '../../css/admin-shell.css';
import BorderGlow from '@/Components/BorderGlow';
import DashboardGooeyNav from '@/Components/DashboardGooeyNav';
import GridScan from '@/Components/GridScan';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

let hasPlayedGridIntro = false;

function getInitials(name = '') {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (!parts.length) {
        return 'A';
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function AdminNavIcon({ name }) {
    switch (name) {
        case 'dashboard':
            return (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7" rx="1.8" />
                    <rect x="14" y="3" width="7" height="7" rx="1.8" />
                    <rect x="3" y="14" width="7" height="7" rx="1.8" />
                    <rect x="14" y="14" width="7" height="7" rx="1.8" />
                </svg>
            );
        case 'inbox':
            return (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 13h4l2 3h4l2-3h4" />
                    <path d="M5.4 5h13.2a1.6 1.6 0 011.55 1.2L21 13v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5l.85-6.8A1.6 1.6 0 015.4 5z" />
                </svg>
            );
        case 'schedule':
            return (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                </svg>
            );
        case 'buildings':
            return (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 20h16M6 20V5a1 1 0 011-1h10a1 1 0 011 1v15" />
                    <path d="M10 9h1M13 9h1M10 13h1M13 13h1M11 20v-3h2v3" />
                </svg>
            );
        case 'rooms':
            return (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 20V5a1 1 0 011-1h12a1 1 0 011 1v15" />
                    <path d="M3 20h18M15 12h.01" />
                </svg>
            );
        case 'profile':
        default:
            return (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 19.5c1.6-3 4.2-4.5 7-4.5s5.4 1.5 7 4.5" />
                </svg>
            );
    }
}

const adminNavGroups = [
    {
        label: 'Menu',
        items: [
            ['Dashboard', 'admin.dashboard', 'dashboard'],
            ['Jadwal', 'admin.schedule', 'schedule'],
            ['Gedung & Ruangan', 'admin.buildings.index', 'buildings'],
        ],
    },
    {
        label: 'Akun',
        items: [['Profil', 'profile.edit', 'profile']],
    },
];

function LogoutIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M10 5H6.8A1.8 1.8 0 005 6.8v10.4A1.8 1.8 0 006.8 19H10" />
            <path d="M14.5 8.5L18 12l-3.5 3.5M9 12h9" />
        </svg>
    );
}

export default function AuthenticatedLayout({
    header,
    children,
    backgroundVariant = 'default',
}) {
    const { auth, flash } = usePage().props;
    const admin = auth.user.role === 'admin';
    const [playIntro] = useState(() => {
        if (hasPlayedGridIntro) {
            return false;
        }
        hasPlayedGridIntro = true;
        return true;
    });
    const [logoutModalOpen, setLogoutModalOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!logoutModalOpen) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !loggingOut) {
                setLogoutModalOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [logoutModalOpen, loggingOut]);

    const handleConfirmLogout = () => {
        if (loggingOut) {
            return;
        }

        setLoggingOut(true);
        router.post(
            route('logout'),
            {},
            {
                onFinish: () => setLoggingOut(false),
            },
        );
    };

    const logoutModal = logoutModalOpen && (
        <div
            className="rk-logout-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-logout-title"
            data-grid-scan-ignore
            onClick={() => {
                if (!loggingOut) {
                    setLogoutModalOpen(false);
                }
            }}
        >
            <div
                className="rk-logout-card"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="rk-logout-badge" aria-hidden="true">
                    <LogoutIcon />
                </div>
                <h2 id="rk-logout-title" className="rk-logout-title">
                    Keluar dari akun?
                </h2>
                <p className="rk-logout-text">
                    Anda akan mengakhiri sesi sebagai{' '}
                    <span>{auth.user.name}</span>. Anda perlu masuk kembali
                    untuk mengakses RuangKampus.
                </p>
                <div className="rk-logout-actions">
                    <button
                        type="button"
                        className="rk-logout-btn rk-logout-btn--cancel"
                        onClick={() => setLogoutModalOpen(false)}
                        disabled={loggingOut}
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        className="rk-logout-btn rk-logout-btn--confirm"
                        onClick={handleConfirmLogout}
                        disabled={loggingOut}
                    >
                        {loggingOut ? 'Keluar...' : 'Ya, keluar'}
                    </button>
                </div>
            </div>
        </div>
    );

    if (admin) {
        return (
            <div
                className={`admin-console${logoutModalOpen ? ' is-logout-open' : ''}`}
            >
                <div className="admin-mobile-bar">
                    <Link
                        className="admin-brand"
                        href={route('admin.dashboard')}
                    >
                        <span className="admin-brand-mark">R</span>
                        <span>RuangKampus</span>
                    </Link>
                    <button
                        type="button"
                        className="admin-mobile-menu-btn"
                        aria-label="Buka navigasi admin"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            aria-hidden="true"
                        >
                            <path d="M4 7h16M4 12h16M4 17h16" />
                        </svg>
                    </button>
                </div>

                <div
                    className={`admin-drawer-backdrop${mobileMenuOpen ? ' is-open' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                />

                <aside
                    className={`admin-sidebar${mobileMenuOpen ? ' is-open' : ''}`}
                >
                    <div className="admin-brand-row">
                        <Link
                            className="admin-brand"
                            href={route('admin.dashboard')}
                            onClick={() => setMobileMenuOpen(false)}
                        >
                            <span className="admin-brand-mark">R</span>
                            <span>RuangKampus</span>
                        </Link>
                    </div>

                    <nav
                        className="admin-nav-groups"
                        aria-label="Navigasi admin"
                    >
                        {adminNavGroups.map((group) => (
                            <div key={group.label}>
                                <div className="admin-nav-group-label">
                                    {group.label}
                                </div>
                                <div className="admin-nav-list">
                                    {group.items.map(([label, name, icon]) => {
                                        const isActive =
                                            route().current(name) ||
                                            (name === 'admin.dashboard' &&
                                                route().current(
                                                    'admin.bookings.*',
                                                )) ||
                                            (name === 'admin.buildings.index' &&
                                                (route().current(
                                                    'admin.buildings.*',
                                                ) ||
                                                    route().current(
                                                        'admin.rooms.*',
                                                    ))) ||
                                            (name.endsWith('.index') &&
                                                route().current(
                                                    name.replace('.index', '.*'),
                                                ));

                                        return (
                                            <Link
                                                key={name}
                                                href={route(name)}
                                                onClick={() =>
                                                    setMobileMenuOpen(false)
                                                }
                                                className={`admin-nav-item${isActive ? ' is-active' : ''}`}
                                            >
                                                <AdminNavIcon name={icon} />
                                                <span>{label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>

                    <div className="admin-sidebar-footer">
                        <div className="admin-user-card">
                            <span
                                className="admin-user-avatar"
                                aria-hidden="true"
                            >
                                {getInitials(auth.user.name)}
                            </span>
                            <div className="admin-user-meta">
                                <div className="admin-user-name">
                                    {auth.user.name}
                                </div>
                                <div className="admin-user-email">
                                    {auth.user.email}
                                </div>
                            </div>
                            <button
                                type="button"
                                className="admin-logout-btn"
                                aria-label="Keluar dari akun admin"
                                title="Keluar"
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    setLogoutModalOpen(true);
                                }}
                            >
                                <LogoutIcon />
                            </button>
                        </div>
                    </div>
                </aside>

                <div className="admin-main-wrap">
                    <main className="admin-main-inner">
                        {header}
                        {flash?.success && (
                            <div className="flash">{flash.success}</div>
                        )}
                        {children}
                    </main>
                </div>

                {logoutModal}
            </div>
        );
    }

    return (
        <div
            className={`borrower-shell${backgroundVariant === 'neon-white' ? ' borrower-shell--neon' : ''}${backgroundVariant === 'dimmed' ? ' borrower-shell--dimmed' : ''}${logoutModalOpen ? ' is-logout-open' : ''}`}
        >
            {backgroundVariant === 'neon-white' ? (
                <div className="rk-neon-white-bg" aria-hidden="true">
                    <span className="rk-neon-orb rk-neon-orb--1" />
                    <span className="rk-neon-orb rk-neon-orb--2" />
                    <span className="rk-neon-orb rk-neon-orb--3" />
                    <span className="rk-neon-silhouette" />
                </div>
            ) : (
                <>
                    <GridScan
                        className="dashboard-grid-scan"
                        linesColor="#666666"
                        scanColor="#a1a1aa"
                        cells={8}
                        lineThickness={1}
                        lineStyle="solid"
                        depth={3}
                        depthFade={0.6}
                        parallax={1}
                        points={true}
                        reflection={0.35}
                        shading={0.7}
                        scanDirection="forward"
                        scanDuration={2.4}
                        scanDelay={1.6}
                        scanWidth={1}
                        trail={0.5}
                        glow={0.6}
                        autoScan={true}
                        interactive={true}
                        clickEffect="ping"
                        enableWebcam={false}
                        showPreview={true}
                        enableGyro={false}
                        intro={playIntro}
                        lightMode={false}
                        dpr={1.25}
                        aria-hidden="true"
                    />
                    <div
                        className="dashboard-video-shade"
                        aria-hidden="true"
                    />
                </>
            )}

            <header className="dashboard-topbar">
                <BorderGlow
                    className="dashboard-nav-glow"
                    edgeSensitivity={25}
                    glowColor="0 0 100"
                    backgroundColor="transparent"
                    borderRadius={999}
                    glowRadius={36}
                    glowIntensity={1}
                    coneSpread={25}
                    animated={false}
                    fillOpacity={0}
                    colors={['#ffffff', '#f4f4f5', '#d4d4d8']}
                    data-grid-scan-ignore
                >
                    <div className="dashboard-nav-frame">
                        <Link
                            className="dashboard-brand"
                            href={route('buildings.index')}
                            aria-label="Kembali ke pilihan gedung RuangKampus"
                        >
                            <span className="dashboard-brand-mark">R</span>
                            <span>RuangKampus</span>
                        </Link>

                        <DashboardGooeyNav />

                        <button
                            type="button"
                            onClick={() => setLogoutModalOpen(true)}
                            className="dashboard-logout"
                            aria-label="Keluar dari RuangKampus"
                            title="Keluar"
                        >
                            <LogoutIcon />
                        </button>
                    </div>
                </BorderGlow>
            </header>

            <div className="container-app borrower-content">
                <main>
                    {header}
                    {flash?.success && (
                        <div className="flash">{flash.success}</div>
                    )}
                    {children}
                </main>
            </div>

            {logoutModal}
        </div>
    );
}

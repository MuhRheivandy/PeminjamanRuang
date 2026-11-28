import BorderGlow from '@/Components/BorderGlow';
import DashboardGooeyNav from '@/Components/DashboardGooeyNav';
import GridScan from '@/Components/GridScan';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

let hasPlayedGridIntro = false;

const adminLinks = [
    ['Ringkasan', 'admin.dashboard'],
    ['Pengajuan Masuk', 'admin.bookings.index'],
    ['Jadwal', 'admin.schedule'],
    ['Gedung', 'admin.buildings.index'],
    ['Ruangan', 'admin.rooms.index'],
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

    if (admin) {
        const navigation = adminLinks.map(([label, name]) => (
            <Link
                key={name}
                href={route(name)}
                className={`nav-link ${
                    route().current(name) ||
                    route().current(name.replace('.index', '.*'))
                        ? 'active'
                        : ''
                }`}
            >
                {label}
            </Link>
        ));

        return (
            <div className="page-bg">
                <nav className="app-nav">
                    <div className="container-app nav-row">
                        <Link
                            className="brand"
                            href={route('admin.dashboard')}
                        >
                            <span className="brand-mark">R</span>
                            <span>RuangKampus</span>
                        </Link>
                        <Link
                            className="nav-link ml-auto hidden sm:block"
                            href={route('profile.edit')}
                        >
                            {auth.user.name}
                        </Link>
                        <Link
                            as="button"
                            method="post"
                            href={route('logout')}
                            className="btn btn-light hidden sm:inline-flex"
                        >
                            Keluar
                        </Link>
                    </div>
                </nav>

                <div className="container-app page-pad">
                    <div className="admin-shell">
                        <aside className="glass admin-side">
                            {navigation}
                            <Link
                                className="nav-link"
                                href={route('profile.edit')}
                            >
                                Profil
                            </Link>
                            <Link
                                as="button"
                                method="post"
                                href={route('logout')}
                                className="nav-link"
                            >
                                Keluar
                            </Link>
                        </aside>
                        <main>
                            {header}
                            {flash?.success && (
                                <div className="flash">{flash.success}</div>
                            )}
                            {children}
                        </main>
                    </div>
                </div>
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

            {logoutModalOpen && (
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
                            <span>{auth.user.name}</span>. Anda perlu masuk
                            kembali untuk mengakses peminjaman ruang.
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
            )}
        </div>
    );
}

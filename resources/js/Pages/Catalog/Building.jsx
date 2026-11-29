import CardSwap, { Card } from '@/Components/CardSwap';
import ShinyText from '@/Components/ShinyText';
import TechText from '@/Components/TechText';
import { Empty } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useRef, useState } from 'react';

export default function Building({ building, rooms }) {
    const swapRef = useRef(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [leaving, setLeaving] = useState(false);
    const activeRoom = rooms[activeIndex] ?? rooms[0] ?? null;
    const facilities = Array.isArray(activeRoom?.facilities)
        ? activeRoom.facilities
        : [];

    const goBackToBuildings = (e) => {
        const reduced = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)',
        )?.matches;
        if (
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey ||
            e.button !== 0 ||
            reduced
        ) {
            return;
        }
        e.preventDefault();
        if (leaving) return;
        setLeaving(true);
        window.setTimeout(() => {
            router.visit(route('buildings.index'));
        }, 200);
    };

    return (
        <AuthenticatedLayout backgroundVariant="dimmed">
            <Head title={building.name} />
            {rooms.length ? (
                <div className={`rk-building-view${leaving ? ' is-leaving' : ''}`}>
                <div className="rk-building-split">
                    <div className="rk-building-left">
                        <div className="rk-room-swap-stage">
                            <CardSwap
                                ref={swapRef}
                                width={620}
                                height={415}
                                cardDistance={-52}
                                verticalDistance={62}
                                depth={90}
                                skewAmount={-6}
                                visibleCards={Math.min(4, rooms.length)}
                                cardRadius={18}
                                delay={4000}
                                speed={1}
                                bounce={0.35}
                                parallax={0.5}
                                hoverSpread={0.12}
                                dim={0.5}
                                autoplay
                                pauseOnHover
                                draggable
                                onChange={(index) => setActiveIndex(index)}
                            >
                                {rooms.map((room, index) => {
                                    const isMaint = Boolean(
                                        room.is_maintenance ||
                                            building.is_maintenance,
                                    );
                                    return (
                                    <Card key={room.id}>
                                        <div className="rk-swap-room">
                                            <div className="rk-swap-room-head">
                                                <span
                                                    className={
                                                        isMaint
                                                            ? 'rk-maint-pill'
                                                            : 'rk-swap-room-badge'
                                                    }
                                                >
                                                    {isMaint
                                                        ? 'Dalam perbaikan'
                                                        : room.room_type}
                                                </span>
                                                <span className="rk-swap-room-count">
                                                    {String(index + 1).padStart(
                                                        2,
                                                        '0',
                                                    )}{' '}
                                                    /{' '}
                                                    {String(
                                                        rooms.length,
                                                    ).padStart(2, '0')}
                                                </span>
                                            </div>
                                            <div className="rk-swap-room-media">
                                                <img
                                                    src={room.image_path}
                                                    alt={`Ilustrasi ${room.name}`}
                                                    draggable={false}
                                                />
                                            </div>
                                            <div className="rk-swap-room-foot">
                                                <div className="rk-swap-room-info">
                                                    <h2>{room.name}</h2>
                                                    <p>
                                                        Kapasitas{' '}
                                                        {room.capacity} orang
                                                        {room.location_label
                                                            ? ` • ${room.location_label}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                {isMaint ? (
                                                    <span
                                                        className="rk-swap-room-action rk-swap-room-action--disabled"
                                                        aria-disabled="true"
                                                    >
                                                        Tidak tersedia
                                                    </span>
                                                ) : (
                                                    <Link
                                                        className="rk-swap-room-action"
                                                        href={route(
                                                            'rooms.show',
                                                            room.slug,
                                                        )}
                                                    >
                                                        Cek ketersediaan
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </Card>
                                    );
                                })}
                            </CardSwap>
                        </div>
                    </div>

                    <aside className="rk-building-right">
                        <div className="rk-building-tech-title">
                            <TechText
                                text={`Gedung ${building.name}`}
                                fontWeight={600}
                                fontSize={72}
                                reveal="letter"
                                dashLength={4}
                                dashGap={2}
                                specks={15}
                                intro="none"
                                introDuration={2}
                                clickKick
                                guides={false}
                                fontFamily=""
                                letterSpacing={-0.05}
                                accentColor="currentColor"
                                reach={200}
                                softness={0.7}
                                lineStyle="dashed"
                                strokeWidth={1.5}
                                speed={1}
                                bounce={0.4}
                                selection
                                labels
                                color="currentColor"
                                align="left"
                                draggable
                                sweep
                            />
                        </div>

                        {building.description ? (
                            <p className="rk-building-desc">
                                {building.description}
                            </p>
                        ) : null}

                        {activeRoom ? (
                            <div className="rk-room-detail-panel">
                                <div className="rk-room-detail-top">
                                    <span className="rk-swap-room-badge">
                                        {activeRoom.room_type}
                                    </span>
                                    <span className="rk-swap-room-count">
                                        Ruang{' '}
                                        {String(activeIndex + 1).padStart(
                                            2,
                                            '0',
                                        )}{' '}
                                        dari{' '}
                                        {String(rooms.length).padStart(2, '0')}
                                    </span>
                                </div>

                                <h2 className="rk-room-detail-name">
                                    {activeRoom.name}
                                </h2>

                                {(activeRoom.is_maintenance ||
                                    building.is_maintenance) && (
                                    <div className="rk-maint-box">
                                        <strong>
                                            Tidak dapat dipinjam sementara
                                        </strong>
                                        <span>
                                            {building.is_maintenance
                                                ? building.maintenance_reason ||
                                                  'Gedung sedang dalam perbaikan.'
                                                : activeRoom.maintenance_reason ||
                                                  'Ruangan sedang dalam perbaikan.'}
                                        </span>
                                    </div>
                                )}

                                <div className="rk-room-detail-specs">
                                    <div className="rk-room-spec">
                                        <span>Kapasitas</span>
                                        <strong>
                                            {activeRoom.capacity} orang
                                        </strong>
                                    </div>
                                    <div className="rk-room-spec">
                                        <span>Lokasi</span>
                                        <strong>
                                            {activeRoom.location_label ||
                                                `Gedung ${building.name}`}
                                        </strong>
                                    </div>
                                    <div className="rk-room-spec">
                                        <span>Operasional</span>
                                        <strong>05.00–22.00 WIB</strong>
                                    </div>
                                </div>

                                {activeRoom.description ? (
                                    <p className="rk-room-detail-desc">
                                        {activeRoom.description}
                                    </p>
                                ) : null}

                                {facilities.length ? (
                                    <div className="rk-room-facilities">
                                        {facilities.map((facility) => (
                                            <span
                                                key={facility}
                                                className="rk-room-facility-chip"
                                            >
                                                {facility}
                                            </span>
                                        ))}
                                    </div>
                                ) : null}

                                {rooms.length > 1 ? (
                                    <div className="rk-room-detail-actions">
                                        <div className="rk-room-detail-nav">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    swapRef.current?.prev()
                                                }
                                                aria-label="Ruang sebelumnya"
                                            >
                                                <svg
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M19 12H5M11 6l-6 6 6 6" />
                                                </svg>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    swapRef.current?.next()
                                                }
                                                aria-label="Ruang berikutnya"
                                            >
                                                <svg
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M5 12h14M13 6l6 6-6 6" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        ) : null}
                    </aside>
                </div>
                <div className="rk-building-more">
                    <Link
                        className="rk-building-more-link"
                        href={route('buildings.index')}
                        prefetch
                        onClick={goBackToBuildings}
                    >
                        <ShinyText
                            text="Gedung lainnya"
                            color="#b5b5b5"
                            shineColor="#ffffff"
                            speed={2}
                            shineWidth={40}
                            softness={0.8}
                            trigger="loop"
                            delay={0}
                            angle={120}
                            bands={1}
                            glow={0}
                            direction="left"
                            easing="smooth"
                            yoyo={false}
                            followPointer={false}
                            pauseOnHover={false}
                            disabled={false}
                        />
                    </Link>
                </div>
                </div>
            ) : (
                <div className="glass">
                    <Empty
                        title="Belum ada ruang"
                        text="Belum ada ruang aktif di gedung ini."
                    />
                </div>
            )}
        </AuthenticatedLayout>
    );
}

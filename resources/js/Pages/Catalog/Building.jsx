import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ReflectiveCard from '@/Components/buildings/ReflectiveCard';
import { Head, Link } from '@inertiajs/react';
import { Empty, PageTitle } from '@/Components/UI';

export default function Building({ building, rooms }) {
    return (
        <AuthenticatedLayout>
            <Head title={building.name} />
            <PageTitle
                eyebrow="Katalog ruang"
                title={`Gedung ${building.name}`}
                text={building.description}
                action={
                    <Link className="btn btn-light" href={route('buildings.index')}>
                        Semua gedung
                    </Link>
                }
            />
            {rooms.length ? (
                <div className="cards">
                    {rooms.map((room, index) => (
                        <article className="rk-room-card-wrap" key={room.id}>
                            <ReflectiveCard
                                className="rk-room-card"
                                width="100%"
                                height="100%"
                                theme="dark"
                                webcam={false}
                                tint="#ffffff"
                                metalness={1}
                                roughness={0.3}
                                blurStrength={6}
                                shine={1}
                                glare={0.5}
                                grayscale={1}
                                warp={0.6}
                                warpScale={1}
                                bevel={3}
                                tiltStrength={8}
                                radius={24}
                                enableTilt
                                intro={false}
                            >
                                <div className="rk-room-media-wrap">
                                    <img
                                        className="rk-room-media"
                                        src={room.image_path}
                                        loading="lazy"
                                        alt={`Ilustrasi ${room.name}`}
                                    />
                                    <span className="rk-room-pill">{room.room_type}</span>
                                </div>
                                <div className="rk-room-body">
                                    <div className="rk-room-meta">
                                        <span>Gedung {building.name}</span>
                                        <span>
                                            {String(index + 1).padStart(2, '0')} / {String(rooms.length).padStart(2, '0')}
                                        </span>
                                    </div>
                                    <h2 className="rk-room-title">{room.name}</h2>
                                    <p className="rk-room-subtitle">
                                        Kapasitas {room.capacity} orang
                                        {room.location_label ? ` • ${room.location_label}` : ''}
                                    </p>
                                    <Link
                                        className="rk-room-action"
                                        href={route('rooms.show', room.slug)}
                                    >
                                        Cek ketersediaan
                                    </Link>
                                </div>
                            </ReflectiveCard>
                        </article>
                    ))}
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

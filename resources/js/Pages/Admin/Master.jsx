import { Empty, PageTitle } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

const ROOM_TYPES = [
    'Ruang Diskusi',
    'Ruang Rapat',
    'Ruang Seminar',
    'Ruang Serbaguna',
    'Auditorium',
    'Aula',
    'Ruang VIP',
];

function CloseIcon() {
    return (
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
    );
}

const handleCardGlowMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
        '--mx',
        `${event.clientX - rect.left}px`,
    );
    event.currentTarget.style.setProperty(
        '--my',
        `${event.clientY - rect.top}px`,
    );
};

function ImagePlaceholderIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="M21 16l-5.2-5.2a1.2 1.2 0 00-1.7 0L6 19" />
        </svg>
    );
}

export default function Master({ buildings = [] }) {
    const pageErrors = usePage().props.errors || {};
    const [selectedBuildingId, setSelectedBuildingId] = useState(
        () => buildings[0]?.id ?? null,
    );

    const [buildingModal, setBuildingModal] = useState(null); // null | { mode: 'create' | 'edit', item?: Building }
    const [roomModal, setRoomModal] = useState(null); // null | { mode: 'create' | 'edit', item?: Room }
    const [maintenanceModal, setMaintenanceModal] = useState(null); // null | { kind: 'building' | 'room', item }
    const [archiveTarget, setArchiveTarget] = useState(null); // null | { kind: 'building' | 'room', item }
    const [archiving, setArchiving] = useState(false);

    const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);
    const photoInputRef = useRef(null);

    const selectedBuilding = useMemo(() => {
        return (
            buildings.find((b) => b.id === selectedBuildingId) ||
            buildings[0] ||
            null
        );
    }, [buildings, selectedBuildingId]);

    useEffect(() => {
        if (!selectedBuildingId && buildings[0]) {
            setSelectedBuildingId(buildings[0].id);
        }
    }, [buildings, selectedBuildingId]);

    const buildingForm = useForm({
        name: '',
        description: '',
    });

    const roomForm = useForm({
        building_id: selectedBuilding?.id || '',
        name: '',
        room_type: 'Ruang Rapat',
        capacity: '',
        location_label: '',
        description: '',
        photo: null,
    });

    const maintenanceForm = useForm({
        is_maintenance: true,
        maintenance_reason: '',
    });

    const activeBuildings = useMemo(
        () => buildings.filter((b) => !b.archived_at),
        [buildings],
    );

    const isAnyModalOpen = Boolean(
        buildingModal || roomModal || maintenanceModal || archiveTarget,
    );

    useEffect(() => {
        if (!isAnyModalOpen) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key !== 'Escape') {
                return;
            }
            if (buildingModal && !buildingForm.processing) {
                closeBuildingModal();
            } else if (roomModal && !roomForm.processing) {
                closeRoomModal();
            } else if (maintenanceModal && !maintenanceForm.processing) {
                closeMaintenanceModal();
            } else if (archiveTarget && !archiving) {
                setArchiveTarget(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        isAnyModalOpen,
        buildingModal,
        roomModal,
        maintenanceModal,
        archiveTarget,
        buildingForm.processing,
        roomForm.processing,
        maintenanceForm.processing,
        archiving,
    ]);

    useEffect(() => {
        return () => {
            if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(photoPreviewUrl);
            }
        };
    }, [photoPreviewUrl]);

    const openCreateBuilding = () => {
        buildingForm.clearErrors();
        buildingForm.setData({ name: '', description: '' });
        setBuildingModal({ mode: 'create' });
    };

    const openEditBuilding = (building) => {
        buildingForm.clearErrors();
        buildingForm.setData({
            name: building.name || '',
            description: building.description || '',
        });
        setBuildingModal({ mode: 'edit', item: building });
    };

    const closeBuildingModal = () => {
        setBuildingModal(null);
        buildingForm.clearErrors();
    };

    const submitBuilding = (event) => {
        event.preventDefault();

        if (buildingModal?.mode === 'edit' && buildingModal.item) {
            buildingForm.patch(
                route('admin.buildings.update', buildingModal.item.slug),
                {
                    preserveScroll: true,
                    onSuccess: () => closeBuildingModal(),
                },
            );

            return;
        }

        buildingForm.post(route('admin.buildings.store'), {
            preserveScroll: true,
            onSuccess: () => {
                buildingForm.reset();
                closeBuildingModal();
            },
        });
    };

    const openCreateRoom = () => {
        roomForm.clearErrors();
        const defaultBuildingId =
            selectedBuilding && !selectedBuilding.archived_at
                ? selectedBuilding.id
                : activeBuildings[0]?.id || buildings[0]?.id || '';

        roomForm.setData({
            building_id: defaultBuildingId,
            name: '',
            room_type: 'Ruang Rapat',
            capacity: '',
            location_label: '',
            description: '',
            photo: null,
        });
        setPhotoPreviewUrl(null);
        setRoomModal({ mode: 'create' });
    };

    const openEditRoom = (room) => {
        roomForm.clearErrors();
        roomForm.setData({
            building_id: room.building_id,
            name: room.name || '',
            room_type: room.room_type || 'Ruang Rapat',
            capacity: room.capacity ?? '',
            location_label: room.location_label || '',
            description: room.description || '',
            photo: null,
        });
        setPhotoPreviewUrl(room.image_path || null);
        setRoomModal({ mode: 'edit', item: room });
    };

    const closeRoomModal = () => {
        if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(photoPreviewUrl);
        }
        setPhotoPreviewUrl(null);
        setRoomModal(null);
        roomForm.clearErrors();
        if (photoInputRef.current) {
            photoInputRef.current.value = '';
        }
    };

    const handlePhotoChange = (event) => {
        const file = event.target.files?.[0] || null;
        if (!file) {
            return;
        }
        if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(photoPreviewUrl);
        }
        roomForm.setData('photo', file);
        setPhotoPreviewUrl(URL.createObjectURL(file));
    };

    const submitRoom = (event) => {
        event.preventDefault();

        if (roomModal?.mode === 'edit' && roomModal.item) {
            roomForm
                .transform((data) => ({
                    ...data,
                    _method: 'patch',
                }))
                .post(route('admin.rooms.update', roomModal.item.slug), {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => {
                        setSelectedBuildingId(Number(roomForm.data.building_id));
                        closeRoomModal();
                    },
                    onFinish: () => {
                        roomForm.transform((data) => data);
                    },
                });

            return;
        }

        roomForm
            .transform((data) => data)
            .post(route('admin.rooms.store'), {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedBuildingId(Number(roomForm.data.building_id));
                    roomForm.reset();
                    closeRoomModal();
                },
            });
    };

    const openMaintenanceModal = (kind, item) => {
        maintenanceForm.clearErrors();
        maintenanceForm.setData({
            is_maintenance: true,
            maintenance_reason: item.maintenance_reason || '',
        });
        setMaintenanceModal({ kind, item });
    };

    const closeMaintenanceModal = () => {
        setMaintenanceModal(null);
        maintenanceForm.clearErrors();
    };

    const submitMaintenance = (event) => {
        event.preventDefault();
        if (!maintenanceModal) return;

        const routeName =
            maintenanceModal.kind === 'building'
                ? 'admin.buildings.maintenance'
                : 'admin.rooms.maintenance';

        maintenanceForm.post(route(routeName, maintenanceModal.item.slug), {
            preserveScroll: true,
            onSuccess: () => closeMaintenanceModal(),
        });
    };

    const reactivateItem = (kind, item) => {
        const routeName =
            kind === 'building'
                ? 'admin.buildings.maintenance'
                : 'admin.rooms.maintenance';

        router.post(
            route(routeName, item.slug),
            { is_maintenance: false, maintenance_reason: '' },
            { preserveScroll: true },
        );
    };

    const confirmArchive = () => {
        if (!archiveTarget || archiving) {
            return;
        }

        setArchiving(true);
        const routeName =
            archiveTarget.kind === 'building'
                ? 'admin.buildings.archive'
                : 'admin.rooms.archive';

        router.post(
            route(routeName, archiveTarget.item.slug),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setArchiveTarget(null);
                },
                onFinish: () => {
                    setArchiving(false);
                },
            },
        );
    };

    const rooms = selectedBuilding?.rooms || [];

    return (
        <AuthenticatedLayout>
            <Head title="Gedung & Ruangan" />

            <div
                className={`admin-master-page admin-master-shell${isAnyModalOpen ? ' is-modal-open' : ''}`}
            >
                {/* Center Main Area: Rooms for Selected Building */}
                <div className="admin-master-center">
                    <PageTitle
                        title="Kelola gedung & ruangan"
                        text="Pilih gedung di bar kanan untuk mengelola ruangan dan fotonya."
                    />

                    {pageErrors.archive && (
                        <div className="admin-alert-error" role="alert">
                            {pageErrors.archive}
                        </div>
                    )}

                    <div className="admin-master-rooms-plain">
                        <div
                            className="admin-master-rooms-plain-head admin-glow-card"
                            onMouseMove={handleCardGlowMove}
                        >
                            <div className="min-w-0">
                                <span className="admin-panel-eyebrow">
                                    Daftar ruangan
                                </span>
                                <div className="admin-room-building-title-row">
                                    <h2>
                                        {selectedBuilding
                                            ? selectedBuilding.name
                                            : 'Pilih gedung'}
                                    </h2>
                                    {selectedBuilding && (
                                        <span className="admin-room-count-pill">
                                            {rooms.length} ruangan
                                        </span>
                                    )}
                                </div>
                                {selectedBuilding?.description && (
                                    <p className="muted mt-1 text-xs">
                                        {selectedBuilding.description}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                className="btn btn-primary admin-btn-sm"
                                onClick={openCreateRoom}
                                disabled={!activeBuildings.length}
                            >
                                + Tambah ruangan
                            </button>
                        </div>

                        {selectedBuilding && rooms.length ? (
                            <div className="admin-room-list">
                                {rooms.map((room) => (
                                    <div
                                        key={room.id}
                                        className="admin-room-item admin-glow-card"
                                        onMouseMove={handleCardGlowMove}
                                    >
                                        <div className="admin-room-thumb">
                                            {room.image_path ? (
                                                <img
                                                    src={room.image_path}
                                                    alt={room.name}
                                                />
                                            ) : (
                                                <span className="admin-room-thumb-empty">
                                                    <ImagePlaceholderIcon />
                                                </span>
                                            )}
                                        </div>

                                        <div className="admin-room-info">
                                            <div className="admin-room-title-row">
                                                <h3>{room.name}</h3>
                                            </div>
                                            <div className="admin-room-meta">
                                                <span>{room.room_type}</span>
                                                    {room.location_label && (
                                                        <>
                                                            <span>•</span>
                                                            <span>
                                                                {
                                                                    room.location_label
                                                                }
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                                {room.is_maintenance &&
                                                    room.maintenance_reason && (
                                                        <p className="admin-maintenance-note">
                                                            Perbaikan:{' '}
                                                            {
                                                                room.maintenance_reason
                                                            }
                                                        </p>
                                                    )}
                                            </div>

                                        <div className="admin-room-cap-col">
                                            <span className="admin-room-cap-value">
                                                {room.capacity} orang
                                            </span>
                                        </div>

                                        <div className="admin-room-status-col">
                                            <span
                                                className={`admin-master-status ${
                                                    room.archived_at
                                                        ? 'is-archived'
                                                        : room.is_maintenance
                                                          ? 'is-maintenance'
                                                          : 'is-active'
                                                }`}
                                            >
                                                {room.archived_at
                                                    ? 'Diarsipkan'
                                                    : room.is_maintenance
                                                      ? 'Perbaikan'
                                                      : 'Aktif'}
                                            </span>
                                        </div>

                                        <div className="admin-room-actions">
                                            <button
                                                type="button"
                                                className="btn btn-soft admin-btn-xs"
                                                onClick={() =>
                                                    openEditRoom(room)
                                                }
                                            >
                                                Edit
                                            </button>
                                            {!room.archived_at &&
                                                (room.is_maintenance ? (
                                                    <button
                                                        type="button"
                                                        className="btn btn-soft admin-btn-xs"
                                                        onClick={() =>
                                                            reactivateItem(
                                                                'room',
                                                                room,
                                                            )
                                                        }
                                                    >
                                                        Aktifkan
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="btn admin-btn-warn admin-btn-xs"
                                                        onClick={() =>
                                                            openMaintenanceModal(
                                                                'room',
                                                                room,
                                                            )
                                                        }
                                                    >
                                                        Perbaikan
                                                    </button>
                                                ))}
                                            {!room.archived_at && (
                                                <button
                                                    type="button"
                                                    className="btn btn-danger admin-btn-xs"
                                                    onClick={() =>
                                                        setArchiveTarget({
                                                            kind: 'room',
                                                            item: room,
                                                        })
                                                    }
                                                >
                                                    Arsip
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <Empty
                                title={
                                    selectedBuilding
                                        ? `Belum ada ruangan di ${selectedBuilding.name}`
                                        : 'Pilih gedung di bar kanan'
                                }
                                text="Klik Tambah ruangan untuk menambahkan ruang baru beserta fotonya."
                            />
                        )}
                    </div>
                </div>

                {/* Right Docked Sidebar Bar: Buildings */}
                <aside className="admin-master-rightbar">
                    <div className="admin-master-rightbar-head">
                        <div>
                            <h2>Daftar gedung</h2>
                            <p className="muted text-xs">
                                {buildings.length} gedung terdaftar
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-primary admin-btn-sm"
                            onClick={openCreateBuilding}
                        >
                            + Gedung
                        </button>
                    </div>

                    {buildings.length ? (
                        <div className="admin-building-list">
                            {buildings.map((building) => {
                                const isSelected =
                                    selectedBuilding?.id === building.id;

                                return (
                                    <div
                                        key={building.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() =>
                                            setSelectedBuildingId(building.id)
                                        }
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                setSelectedBuildingId(
                                                    building.id,
                                                );
                                            }
                                        }}
                                        className={`admin-building-item admin-glow-card${isSelected ? ' is-selected' : ''}`}
                                        onMouseMove={handleCardGlowMove}
                                    >
                                        <div className="admin-building-item-top">
                                            <div className="min-w-0">
                                                <div className="admin-building-name">
                                                    {building.name}
                                                </div>
                                                <div className="admin-building-meta">
                                                    {building.rooms_count}{' '}
                                                    ruangan
                                                </div>
                                            </div>
                                            <span
                                                className={`admin-master-status ${
                                                    building.archived_at
                                                        ? 'is-archived'
                                                        : building.is_maintenance
                                                          ? 'is-maintenance'
                                                          : 'is-active'
                                                }`}
                                            >
                                                {building.archived_at
                                                    ? 'Diarsipkan'
                                                    : building.is_maintenance
                                                      ? 'Perbaikan'
                                                      : 'Aktif'}
                                            </span>
                                        </div>

                                        {building.is_maintenance &&
                                            building.maintenance_reason && (
                                                <p className="admin-maintenance-note">
                                                    {building.maintenance_reason}
                                                </p>
                                            )}

                                        <div className="admin-building-item-actions">
                                            <button
                                                type="button"
                                                className="btn btn-soft admin-btn-xs"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openEditBuilding(building);
                                                }}
                                            >
                                                Edit
                                            </button>
                                            {!building.archived_at &&
                                                (building.is_maintenance ? (
                                                    <button
                                                        type="button"
                                                        className="btn btn-soft admin-btn-xs"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            reactivateItem(
                                                                'building',
                                                                building,
                                                            );
                                                        }}
                                                    >
                                                        Aktifkan
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="btn admin-btn-warn admin-btn-xs"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openMaintenanceModal(
                                                                'building',
                                                                building,
                                                            );
                                                        }}
                                                    >
                                                        Perbaikan
                                                    </button>
                                                ))}
                                            {!building.archived_at && (
                                                <button
                                                    type="button"
                                                    className="btn btn-danger admin-btn-xs"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setArchiveTarget({
                                                            kind: 'building',
                                                            item: building,
                                                        });
                                                    }}
                                                >
                                                    Arsip
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <Empty
                            title="Belum ada gedung"
                            text="Klik + Gedung untuk mulai menambahkan data."
                        />
                    )}
                </aside>
            </div>

            {/* Popup Modal: Tambah / Edit Gedung */}
            {buildingModal && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-building-modal-title"
                    onClick={() => {
                        if (!buildingForm.processing) {
                            closeBuildingModal();
                        }
                    }}
                >
                    <div
                        className="rk-popup-card rk-popup-card--compact"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    MASTER GEDUNG
                                </span>
                                <h2 id="rk-building-modal-title">
                                    {buildingModal.mode === 'edit'
                                        ? 'Edit gedung'
                                        : 'Tambah gedung baru'}
                                </h2>
                                <p>
                                    Lengkapi nama dan deskripsi singkat gedung
                                    kampus.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={closeBuildingModal}
                                disabled={buildingForm.processing}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form
                            onSubmit={submitBuilding}
                            className="rk-popup-form"
                        >
                            <div className="rk-popup-stack">
                                <div className="rk-popup-field">
                                    <label htmlFor="building-name">
                                        Nama gedung
                                    </label>
                                    <input
                                        id="building-name"
                                        type="text"
                                        className="rk-popup-input"
                                        value={buildingForm.data.name}
                                        onChange={(e) =>
                                            buildingForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Gedung Cacuk"
                                    />
                                    {buildingForm.errors.name && (
                                        <p className="rk-popup-error">
                                            {buildingForm.errors.name}
                                        </p>
                                    )}
                                </div>

                                <div className="rk-popup-field">
                                    <label htmlFor="building-desc">
                                        Deskripsi
                                    </label>
                                    <textarea
                                        id="building-desc"
                                        rows={3}
                                        className="rk-popup-input"
                                        value={buildingForm.data.description}
                                        onChange={(e) =>
                                            buildingForm.setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Ringkasan fasilitas atau peruntukan gedung..."
                                    />
                                    {buildingForm.errors.description && (
                                        <p className="rk-popup-error">
                                            {buildingForm.errors.description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="rk-popup-actions">
                                <button
                                    type="button"
                                    className="rk-profile-btn rk-profile-btn--secondary"
                                    onClick={closeBuildingModal}
                                    disabled={buildingForm.processing}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="rk-profile-btn rk-profile-btn--primary"
                                    disabled={buildingForm.processing}
                                >
                                    {buildingForm.processing
                                        ? 'Menyimpan...'
                                        : buildingModal.mode === 'edit'
                                          ? 'Simpan perubahan'
                                          : 'Tambah gedung'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Popup Modal: Tambah / Edit Ruangan (dengan upload/edit foto) */}
            {roomModal && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-room-modal-title"
                    onClick={() => {
                        if (!roomForm.processing) {
                            closeRoomModal();
                        }
                    }}
                >
                    <div
                        className="rk-popup-card"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    MASTER RUANGAN
                                </span>
                                <h2 id="rk-room-modal-title">
                                    {roomModal.mode === 'edit'
                                        ? 'Edit ruangan'
                                        : 'Tambah ruangan baru'}
                                </h2>
                                <p>
                                    Atur informasi ruangan dan unggah atau ganti
                                    foto tampilan ruang.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={closeRoomModal}
                                disabled={roomForm.processing}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={submitRoom} className="rk-popup-form">
                            <div className="rk-popup-stack">
                                {/* Photo Picker */}
                                <div className="rk-popup-field">
                                    <label>Foto ruangan</label>
                                    <div className="admin-photo-picker">
                                        <div className="admin-photo-preview">
                                            {photoPreviewUrl ? (
                                                <img
                                                    src={photoPreviewUrl}
                                                    alt="Pratinjau foto ruangan"
                                                />
                                            ) : (
                                                <div className="admin-photo-empty">
                                                    <ImagePlaceholderIcon />
                                                    <span>Belum ada foto</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="admin-photo-controls">
                                            <input
                                                ref={photoInputRef}
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp"
                                                className="hidden"
                                                onChange={handlePhotoChange}
                                            />
                                            <button
                                                type="button"
                                                className="rk-profile-btn rk-profile-btn--secondary admin-photo-btn"
                                                onClick={() =>
                                                    photoInputRef.current?.click()
                                                }
                                            >
                                                {photoPreviewUrl
                                                    ? 'Ganti foto ruangan'
                                                    : 'Pilih foto ruangan'}
                                            </button>
                                            <p className="admin-photo-hint">
                                                Format JPG, PNG, atau WebP •
                                                Maks. 4 MB
                                            </p>
                                            {roomForm.data.photo && (
                                                <p className="admin-photo-selected">
                                                    File baru:{' '}
                                                    {roomForm.data.photo.name}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    {roomForm.errors.photo && (
                                        <p className="rk-popup-error">
                                            {roomForm.errors.photo}
                                        </p>
                                    )}
                                </div>

                                <div className="rk-popup-grid">
                                    <div className="rk-popup-field">
                                        <label htmlFor="room-building">
                                            Gedung
                                        </label>
                                        <select
                                            id="room-building"
                                            className="rk-popup-input"
                                            value={roomForm.data.building_id}
                                            onChange={(e) =>
                                                roomForm.setData(
                                                    'building_id',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {activeBuildings.map((b) => (
                                                <option value={b.id} key={b.id}>
                                                    {b.name}
                                                </option>
                                            ))}
                                        </select>
                                        {roomForm.errors.building_id && (
                                            <p className="rk-popup-error">
                                                {roomForm.errors.building_id}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rk-popup-field">
                                        <label htmlFor="room-type">
                                            Jenis ruangan
                                        </label>
                                        <select
                                            id="room-type"
                                            className="rk-popup-input"
                                            value={roomForm.data.room_type}
                                            onChange={(e) =>
                                                roomForm.setData(
                                                    'room_type',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {ROOM_TYPES.map((type) => (
                                                <option key={type} value={type}>
                                                    {type}
                                                </option>
                                            ))}
                                        </select>
                                        {roomForm.errors.room_type && (
                                            <p className="rk-popup-error">
                                                {roomForm.errors.room_type}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rk-popup-field">
                                        <label htmlFor="room-name">
                                            Nama ruangan
                                        </label>
                                        <input
                                            id="room-name"
                                            type="text"
                                            className="rk-popup-input"
                                            value={roomForm.data.name}
                                            onChange={(e) =>
                                                roomForm.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Contoh: Ruang Akasia"
                                        />
                                        {roomForm.errors.name && (
                                            <p className="rk-popup-error">
                                                {roomForm.errors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rk-popup-field">
                                        <label htmlFor="room-capacity">
                                            Kapasitas (orang)
                                        </label>
                                        <input
                                            id="room-capacity"
                                            type="number"
                                            min="1"
                                            className="rk-popup-input"
                                            value={roomForm.data.capacity}
                                            onChange={(e) =>
                                                roomForm.setData(
                                                    'capacity',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="30"
                                        />
                                        {roomForm.errors.capacity && (
                                            <p className="rk-popup-error">
                                                {roomForm.errors.capacity}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="rk-popup-field">
                                    <label htmlFor="room-location">
                                        Lokasi (opsional)
                                    </label>
                                    <input
                                        id="room-location"
                                        type="text"
                                        className="rk-popup-input"
                                        value={roomForm.data.location_label}
                                        onChange={(e) =>
                                            roomForm.setData(
                                                'location_label',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Lantai 2, Sayap Timur"
                                    />
                                    {roomForm.errors.location_label && (
                                        <p className="rk-popup-error">
                                            {roomForm.errors.location_label}
                                        </p>
                                    )}
                                </div>

                                <div className="rk-popup-field">
                                    <label htmlFor="room-desc">Deskripsi</label>
                                    <textarea
                                        id="room-desc"
                                        rows={3}
                                        className="rk-popup-input"
                                        value={roomForm.data.description}
                                        onChange={(e) =>
                                            roomForm.setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Ringkasan fasilitas dan kegunaan ruangan..."
                                    />
                                    {roomForm.errors.description && (
                                        <p className="rk-popup-error">
                                            {roomForm.errors.description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="rk-popup-actions">
                                <button
                                    type="button"
                                    className="rk-profile-btn rk-profile-btn--secondary"
                                    onClick={closeRoomModal}
                                    disabled={roomForm.processing}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="rk-profile-btn rk-profile-btn--primary"
                                    disabled={roomForm.processing}
                                >
                                    {roomForm.processing
                                        ? 'Menyimpan...'
                                        : roomModal.mode === 'edit'
                                          ? 'Simpan perubahan'
                                          : 'Tambah ruangan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Popup Modal: Status Perbaikan / Maintenance */}
            {maintenanceModal && (
                <div
                    className="rk-popup-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-maint-title"
                    onClick={() => {
                        if (!maintenanceForm.processing) {
                            closeMaintenanceModal();
                        }
                    }}
                >
                    <div
                        className="rk-popup-card rk-popup-card--compact"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="rk-popup-head">
                            <div>
                                <span className="rk-popup-eyebrow">
                                    STATUS PERBAIKAN
                                </span>
                                <h2 id="rk-maint-title">
                                    Nonaktifkan sementara{' '}
                                    {maintenanceModal.item.name}?
                                </h2>
                                <p>
                                    {maintenanceModal.kind === 'building'
                                        ? 'Gedung'
                                        : 'Ruangan'}{' '}
                                    tetap terlihat oleh pengguna dengan tanda
                                    peringatan merah dan tidak dapat dipinjam
                                    sampai diaktifkan kembali.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="rk-popup-close"
                                aria-label="Tutup"
                                onClick={closeMaintenanceModal}
                                disabled={maintenanceForm.processing}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <form
                            onSubmit={submitMaintenance}
                            className="rk-popup-form"
                        >
                            <div className="rk-popup-field">
                                <label htmlFor="maintenance-reason">
                                    Keterangan / alasan perbaikan
                                </label>
                                <textarea
                                    id="maintenance-reason"
                                    rows={3}
                                    className="rk-popup-input"
                                    value={
                                        maintenanceForm.data.maintenance_reason
                                    }
                                    onChange={(e) =>
                                        maintenanceForm.setData(
                                            'maintenance_reason',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Contoh: Sedang dalam perbaikan AC dan proyektor hingga 5 Desember."
                                    autoFocus
                                />
                                {maintenanceForm.errors.maintenance_reason && (
                                    <p className="rk-popup-error">
                                        {
                                            maintenanceForm.errors
                                                .maintenance_reason
                                        }
                                    </p>
                                )}
                            </div>

                            <div className="rk-popup-actions">
                                <button
                                    type="button"
                                    className="rk-profile-btn rk-profile-btn--secondary"
                                    onClick={closeMaintenanceModal}
                                    disabled={maintenanceForm.processing}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="rk-detail-btn-danger"
                                    disabled={maintenanceForm.processing}
                                >
                                    {maintenanceForm.processing
                                        ? 'Menyimpan...'
                                        : 'Aktifkan status perbaikan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Popup Modal: Konfirmasi Arsip */}
            {archiveTarget && (
                <div
                    className="rk-logout-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rk-archive-title"
                    onClick={() => {
                        if (!archiving) {
                            setArchiveTarget(null);
                        }
                    }}
                >
                    <div
                        className="rk-logout-card"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h2 id="rk-archive-title" className="rk-logout-title">
                            Arsipkan{' '}
                            {archiveTarget.kind === 'building'
                                ? 'gedung'
                                : 'ruangan'}
                            ?
                        </h2>
                        <p className="rk-logout-text">
                            Data <span>{archiveTarget.item.name}</span> akan
                            diarsipkan dan tidak tampil untuk pengajuan baru.
                            Riwayat peminjaman tetap dipertahankan.
                        </p>
                        <div className="rk-logout-actions">
                            <button
                                type="button"
                                className="rk-logout-btn rk-logout-btn--cancel"
                                onClick={() => setArchiveTarget(null)}
                                disabled={archiving}
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                className="rk-logout-btn rk-logout-btn--confirm"
                                onClick={confirmArchive}
                                disabled={archiving}
                            >
                                {archiving ? 'Mengarsipkan...' : 'Ya, arsipkan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

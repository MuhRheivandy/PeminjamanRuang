import { Empty, Field, PageTitle } from '@/Components/UI';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const ROOM_TYPES = [
    'Ruang Diskusi',
    'Ruang Rapat',
    'Ruang Seminar',
    'Ruang Serbaguna',
    'Auditorium',
    'Aula',
    'Ruang VIP',
];

export default function Master({ kind, items, buildings = [] }) {
    const list = items.data || items;
    const [editing, setEditing] = useState(null);
    const [archiveTarget, setArchiveTarget] = useState(null);
    const [archiving, setArchiving] = useState(false);

    const isBuilding = kind === 'building';
    const empty = isBuilding
        ? { name: '', description: '' }
        : {
              building_id: buildings[0]?.id || '',
              name: '',
              room_type: 'Ruang Rapat',
              capacity: '',
              location_label: '',
              description: '',
          };

    const form = useForm(empty);

    useEffect(() => {
        if (!archiveTarget) {
            return undefined;
        }

        const onKeyDown = (event) => {
            if (event.key === 'Escape' && !archiving) {
                setArchiveTarget(null);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [archiveTarget, archiving]);

    const edit = (item) => {
        setEditing(item);
        form.setData(
            isBuilding
                ? { name: item.name, description: item.description }
                : {
                      building_id: item.building_id,
                      name: item.name,
                      room_type: item.room_type,
                      capacity: item.capacity,
                      location_label: item.location_label || '',
                      description: item.description,
                  },
        );
    };

    const cancelEdit = () => {
        setEditing(null);
        form.setData(empty);
        form.clearErrors();
    };

    const submit = (event) => {
        event.preventDefault();
        const base = isBuilding ? 'admin.buildings' : 'admin.rooms';

        if (editing) {
            form.patch(route(`${base}.update`, editing.slug), {
                onSuccess: () => {
                    setEditing(null);
                    form.setData(empty);
                },
            });

            return;
        }

        form.post(route(`${base}.store`), {
            onSuccess: () => form.reset(),
        });
    };

    const confirmArchive = () => {
        if (!archiveTarget || archiving) {
            return;
        }

        setArchiving(true);
        router.post(
            route(
                `admin.${isBuilding ? 'buildings' : 'rooms'}.archive`,
                archiveTarget.slug,
            ),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setArchiving(false);
                    setArchiveTarget(null);
                },
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title={isBuilding ? 'Gedung' : 'Ruangan'} />
            <PageTitle
                eyebrow="Master data"
                title={isBuilding ? 'Kelola gedung' : 'Kelola ruangan'}
                text="Data bersejarah diarsipkan, bukan dihapus permanen."
            />

            <div className="grid gap-6 xl:grid-cols-[.78fr_1.22fr]">
                <form onSubmit={submit} className="glass self-start p-6">
                    <div className="admin-section-head">
                        <h2>
                            {editing ? 'Edit' : 'Tambah'}{' '}
                            {isBuilding ? 'gedung' : 'ruangan'}
                        </h2>
                        {editing && (
                            <span className="admin-role-tag">Mode edit</span>
                        )}
                    </div>

                    <div className="space-y-4">
                        {!isBuilding && (
                            <>
                                <Field
                                    label="Gedung"
                                    error={form.errors.building_id}
                                >
                                    <select
                                        className="input"
                                        value={form.data.building_id}
                                        onChange={(e) =>
                                            form.setData(
                                                'building_id',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {buildings.map((b) => (
                                            <option value={b.id} key={b.id}>
                                                {b.name}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                <Field
                                    label="Jenis"
                                    error={form.errors.room_type}
                                >
                                    <select
                                        className="input"
                                        value={form.data.room_type}
                                        onChange={(e) =>
                                            form.setData(
                                                'room_type',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {ROOM_TYPES.map((type) => (
                                            <option key={type}>{type}</option>
                                        ))}
                                    </select>
                                </Field>
                            </>
                        )}

                        <Field label="Nama" error={form.errors.name}>
                            <input
                                className="input"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder={
                                    isBuilding
                                        ? 'Contoh: Gedung Cacuk'
                                        : 'Contoh: Ruang Akasia'
                                }
                            />
                        </Field>

                        {!isBuilding && (
                            <div className="grid grid-cols-2 gap-3">
                                <Field
                                    label="Kapasitas"
                                    error={form.errors.capacity}
                                >
                                    <input
                                        className="input"
                                        type="number"
                                        value={form.data.capacity}
                                        onChange={(e) =>
                                            form.setData(
                                                'capacity',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="30"
                                    />
                                </Field>
                                <Field
                                    label="Lokasi"
                                    error={form.errors.location_label}
                                >
                                    <input
                                        className="input"
                                        value={form.data.location_label}
                                        onChange={(e) =>
                                            form.setData(
                                                'location_label',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Lantai 2"
                                    />
                                </Field>
                            </div>
                        )}

                        <Field
                            label="Deskripsi"
                            error={form.errors.description}
                        >
                            <textarea
                                className="input"
                                rows={3}
                                value={form.data.description}
                                onChange={(e) =>
                                    form.setData('description', e.target.value)
                                }
                                placeholder={
                                    isBuilding
                                        ? 'Ringkasan fasilitas atau peruntukan gedung...'
                                        : 'Ringkasan fasilitas ruangan...'
                                }
                            />
                        </Field>

                        <div className="flex items-center gap-2 pt-1">
                            <button
                                className="btn btn-primary"
                                disabled={form.processing}
                            >
                                {form.processing
                                    ? 'Menyimpan...'
                                    : editing
                                      ? 'Perbarui'
                                      : 'Simpan'}
                            </button>
                            {editing && (
                                <button
                                    type="button"
                                    className="btn btn-light"
                                    onClick={cancelEdit}
                                >
                                    Batal
                                </button>
                            )}
                        </div>
                    </div>
                </form>

                <section className="glass p-6">
                    <div className="admin-section-head">
                        <h2>
                            Daftar {isBuilding ? 'gedung' : 'ruangan'}
                        </h2>
                        <span className="muted text-xs">
                            {list.length} total
                        </span>
                    </div>

                    {list.length ? (
                        <div className="table-wrap">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Nama</th>
                                        <th>Informasi</th>
                                        <th>Status</th>
                                        <th />
                                    </tr>
                                </thead>
                                <tbody>
                                    {list.map((x) => (
                                        <tr key={x.id}>
                                            <td className="font-medium text-white">
                                                {x.name}
                                            </td>
                                            <td className="muted">
                                                {isBuilding
                                                    ? `${x.rooms_count} ruang`
                                                    : `${x.room_type} • ${x.capacity} orang`}
                                            </td>
                                            <td>
                                                <span
                                                    className={`admin-master-status ${
                                                        x.archived_at
                                                            ? 'is-archived'
                                                            : 'is-active'
                                                    }`}
                                                >
                                                    {x.archived_at
                                                        ? 'Diarsipkan'
                                                        : 'Aktif'}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-soft mr-2"
                                                    onClick={() => edit(x)}
                                                >
                                                    Edit
                                                </button>
                                                {!x.archived_at && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger"
                                                        onClick={() =>
                                                            setArchiveTarget(x)
                                                        }
                                                    >
                                                        Arsip
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty />
                    )}
                </section>
            </div>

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
                            Arsipkan {isBuilding ? 'gedung' : 'ruangan'}?
                        </h2>
                        <p className="rk-logout-text">
                            Data <span>{archiveTarget.name}</span> akan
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

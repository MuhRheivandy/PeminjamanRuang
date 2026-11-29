import BuildingCarousel from '@/Components/buildings/BuildingCarousel';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useMemo } from 'react';

export default function Buildings({ buildings = [] }) {
    const items = useMemo(
        () =>
            buildings.map((building) => ({
                id: building.id,
                name: building.name,
                roomCount: building.rooms_count,
                description: building.description,
                href: route('buildings.show', building.slug),
                isMaintenance: Boolean(building.is_maintenance),
                maintenanceReason: building.maintenance_reason || '',
            })),
        [buildings],
    );
    return (
        <AuthenticatedLayout>
            <Head title="Gedung" />
            <BuildingCarousel buildings={items} />
        </AuthenticatedLayout>
    );
}

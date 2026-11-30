<?php

namespace Database\Seeders;

use App\Models\Building;
use App\Models\Room;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $descriptions = [
            'Cacuk' => 'Kompleks ruang rapat, seminar, serbaguna, dan auditorium untuk kegiatan akademik.',
            'Manterawu' => 'Pilihan ruang diskusi hingga seminar dalam suasana kampus yang tenang.',
            'TULT' => 'Ruang kolaborasi dan auditorium di lantai 16 dengan beragam kapasitas.',
            'Selaru' => 'Kumpulan ruang fleksibel untuk diskusi, rapat, seminar, dan kegiatan bersama.',
            'Serbaguna' => 'Empat area independen untuk acara besar, aula, dan kebutuhan tamu VIP.',
        ];
        $images = ['Cacuk' => 'building-cacuk.webp', 'Manterawu' => 'building-manterawu.webp', 'TULT' => 'building-tult.webp', 'Selaru' => 'building-selaru.webp', 'Serbaguna' => 'building-gsg.webp'];
        $handle = fopen(base_path('docs/ruangkampus/09_ROOM_CATALOG.csv'), 'r');
        fgetcsv($handle, escape: '');
        while (($row = fgetcsv($handle, escape: '')) !== false) {
            [$buildingName, $name, $type, $capacity, $location, $layout] = $row;
            $building = Building::firstOrCreate(['name' => $buildingName], [
                'slug' => str($buildingName)->slug(), 'description' => $descriptions[$buildingName],
                'image_path' => '/images/illustrations/'.$images[$buildingName],
            ]);
            Room::updateOrCreate(['building_id' => $building->id, 'name' => $name], [
                'slug' => str($buildingName.'-'.$name)->slug(), 'room_type' => $type, 'capacity' => (int) $capacity,
                'location_label' => $location ?: null, 'description' => "{$name} adalah ilustrasi ruang {$type} berkapasitas {$capacity} orang.",
                'facilities' => ['Wi-Fi', 'Proyektor', 'Pendingin ruangan'], 'furniture_layout' => $layout,
                'image_path' => $building->image_path,
            ]);
        }
        fclose($handle);

        $adminEmail = env('DEMO_ADMIN_EMAIL', 'admin@ruangkampus.test');
        $adminPassword = env('DEMO_ADMIN_PASSWORD', 'RuangKampus-Admin-2026!');

        if ($adminEmail && $adminPassword) {
            User::updateOrCreate(
                ['email' => $adminEmail],
                [
                    'name' => 'Admin RuangKampus',
                    'password' => $adminPassword,
                    'role' => 'admin',
                    'identity_number' => 'ADM-001',
                    'phone' => '081234567890',
                ],
            );
        }
    }
}

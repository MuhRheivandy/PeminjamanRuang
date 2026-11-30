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
        $images = [
            'Cacuk' => 'building-cacuk.webp',
            'Manterawu' => 'building-manterawu.webp',
            'TULT' => 'building-tult.webp',
            'Selaru' => 'building-selaru.webp',
            'Serbaguna' => 'building-gsg.webp',
        ];

        $catalog = [
            ['Cacuk', 'Ruang Akasia', 'Ruang Rapat', 15, null, 'tempat duduk sesuai jenis ruang'],
            ['Cacuk', 'Ruang Cendana', 'Ruang Rapat', 30, null, 'tempat duduk sesuai jenis ruang'],
            ['Cacuk', 'Ruang Cemara', 'Ruang Seminar', 60, null, 'tempat duduk sesuai jenis ruang'],
            ['Cacuk', 'Ruang Pinus', 'Ruang Serbaguna', 40, null, 'tanpa meja dan kursi tetap'],
            ['Cacuk', 'Auditorium Meranti', 'Auditorium', 150, null, 'tempat duduk sesuai jenis ruang'],
            ['Cacuk', 'Auditorium Mahoni', 'Auditorium', 300, null, 'tempat duduk sesuai jenis ruang'],
            ['Manterawu', 'Ruang Melati', 'Ruang Diskusi', 8, null, 'tempat duduk sesuai jenis ruang'],
            ['Manterawu', 'Ruang Anggrek', 'Ruang Rapat', 20, null, 'tempat duduk sesuai jenis ruang'],
            ['Manterawu', 'Ruang Dahlia', 'Ruang Rapat', 35, null, 'tempat duduk sesuai jenis ruang'],
            ['Manterawu', 'Ruang Magnolia', 'Ruang Seminar', 70, null, 'tempat duduk sesuai jenis ruang'],
            ['Manterawu', 'Ruang Kenanga', 'Ruang Serbaguna', 40, null, 'tanpa meja dan kursi tetap'],
            ['Manterawu', 'Ruang Seroja', 'Ruang Serbaguna', 60, null, 'fleksibel'],
            ['TULT', 'Ruang Arunika', 'Ruang Diskusi', 6, 'Lantai 16', 'tempat duduk sesuai jenis ruang'],
            ['TULT', 'Ruang Mentari', 'Ruang Rapat', 15, 'Lantai 16', 'tempat duduk sesuai jenis ruang'],
            ['TULT', 'Ruang Cakrawala', 'Ruang Rapat', 20, 'Lantai 16', 'tempat duduk sesuai jenis ruang'],
            ['TULT', 'Ruang Aurora', 'Ruang Rapat', 30, 'Lantai 16', 'tempat duduk sesuai jenis ruang'],
            ['TULT', 'Ruang Renjana', 'Ruang Serbaguna', 50, 'Lantai 16', 'fleksibel'],
            ['TULT', 'Auditorium Dirgantara', 'Auditorium', 100, 'Lantai 16', 'tempat duduk sesuai jenis ruang'],
            ['Selaru', 'Ruang Safir', 'Ruang Diskusi', 10, null, 'tempat duduk sesuai jenis ruang'],
            ['Selaru', 'Ruang Zamrud', 'Ruang Rapat', 20, null, 'tempat duduk sesuai jenis ruang'],
            ['Selaru', 'Ruang Giok', 'Ruang Rapat', 30, null, 'tempat duduk sesuai jenis ruang'],
            ['Selaru', 'Ruang Intan', 'Ruang Seminar', 80, null, 'tempat duduk sesuai jenis ruang'],
            ['Selaru', 'Ruang Topaz', 'Ruang Serbaguna', 40, null, 'tanpa meja dan kursi tetap'],
            ['Selaru', 'Ruang Mutiara', 'Ruang Serbaguna', 60, null, 'fleksibel'],
            ['Serbaguna', 'Ruang Nusantara', 'Aula', 500, 'Lantai 1, utama', 'fleksibel'],
            ['Serbaguna', 'Ruang Sriwijaya', 'Aula', 150, 'Lantai 2, kiri', 'fleksibel'],
            ['Serbaguna', 'Ruang Majapahit', 'Aula', 200, 'Lantai 2, kanan', 'fleksibel'],
            ['Serbaguna', 'Ruang Kencana', 'Ruang VIP', 20, 'Area VIP', 'tempat duduk sesuai jenis ruang'],
        ];

        foreach ($catalog as [$buildingName, $name, $type, $capacity, $location, $layout]) {
            $building = Building::firstOrCreate(['name' => $buildingName], [
                'slug' => str($buildingName)->slug(),
                'description' => $descriptions[$buildingName],
                'image_path' => '/images/illustrations/'.$images[$buildingName],
            ]);
            Room::updateOrCreate(['building_id' => $building->id, 'name' => $name], [
                'slug' => str($buildingName.'-'.$name)->slug(),
                'room_type' => $type,
                'capacity' => $capacity,
                'location_label' => $location,
                'description' => "{$name} adalah ilustrasi ruang {$type} berkapasitas {$capacity} orang.",
                'facilities' => ['Wi-Fi', 'Proyektor', 'Pendingin ruangan'],
                'furniture_layout' => $layout,
                'image_path' => $building->image_path,
            ]);
        }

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

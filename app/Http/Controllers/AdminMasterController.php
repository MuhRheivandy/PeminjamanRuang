<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Building;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AdminMasterController extends Controller
{
    public function buildings()
    {
        return Inertia::render('Admin/Master', ['kind' => 'building', 'items' => Building::withCount('rooms')->orderBy('name')->get()]);
    }

    public function rooms()
    {
        return Inertia::render('Admin/Master', ['kind' => 'room', 'items' => Room::with('building')->orderBy('name')->paginate(30), 'buildings' => Building::whereNull('archived_at')->get()]);
    }

    public function storeBuilding(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:100|unique:buildings', 'description' => 'required|string|max:1000']);
        Building::create($d + ['slug' => str($d['name'])->slug()]);

        return back()->with('success', 'Gedung ditambahkan.');
    }

    public function updateBuilding(Request $r, Building $building)
    {
        $d = $r->validate(['name' => 'required|string|max:100|unique:buildings,name,'.$building->id, 'description' => 'required|string|max:1000']);
        $building->update($d + ['slug' => str($d['name'])->slug()]);

        return back()->with('success', 'Gedung diperbarui.');
    }

    public function storeRoom(Request $r)
    {
        $d = $this->roomData($r);
        Room::create($d + ['slug' => str(Building::find($d['building_id'])->name.'-'.$d['name'])->slug(), 'facilities' => ['Wi-Fi', 'Proyektor'], 'furniture_layout' => 'fleksibel']);

        return back()->with('success', 'Ruangan ditambahkan.');
    }

    public function updateRoom(Request $r, Room $room)
    {
        $d = $this->roomData($r, $room);
        if ($this->active($room) && ($room->capacity != (int) $d['capacity'] || $room->room_type !== $d['room_type'] || $room->location_label !== ($d['location_label'] ?? null))) {
            throw ValidationException::withMessages(['capacity' => 'Data inti tidak dapat diubah saat ada booking aktif mendatang.']);
        }$room->update($d);

        return back()->with('success', 'Ruangan diperbarui.');
    }

    public function archiveBuilding(Building $building)
    {
        $active = Booking::whereHas('room', fn ($q) => $q->where('building_id', $building->id))->whereIn('status', ['pending', 'approved'])->where('ends_at', '>', now())->exists();
        if ($active) {
            throw ValidationException::withMessages(['archive' => 'Gedung masih memiliki booking aktif mendatang.']);
        }DB::transaction(fn () => [$building->update(['archived_at' => now()]), $building->rooms()->update(['archived_at' => now()])]);

        return back()->with('success', 'Gedung diarsipkan.');
    }

    public function archiveRoom(Room $room)
    {
        if ($this->active($room)) {
            throw ValidationException::withMessages(['archive' => 'Ruangan masih memiliki booking aktif mendatang.']);
        }$room->update(['archived_at' => now()]);

        return back()->with('success', 'Ruangan diarsipkan.');
    }

    private function active(Room $r)
    {
        return $r->bookings()->whereIn('status', ['pending', 'approved'])->where('ends_at', '>', now())->exists();
    }

    private function roomData(Request $r, ?Room $room = null)
    {
        return $r->validate(['building_id' => 'required|exists:buildings,id', 'name' => 'required|string|max:100', 'room_type' => 'required|in:Ruang Diskusi,Ruang Rapat,Ruang Seminar,Ruang Serbaguna,Auditorium,Aula,Ruang VIP', 'capacity' => 'required|integer|min:1|max:10000', 'location_label' => 'nullable|string|max:100', 'description' => 'required|string|max:1000']);
    }
}

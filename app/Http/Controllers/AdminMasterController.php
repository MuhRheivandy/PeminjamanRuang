<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Building;
use App\Models\Room;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminMasterController extends Controller
{
    public function buildings(): Response
    {
        return $this->renderMaster();
    }

    public function rooms(): Response
    {
        return $this->renderMaster();
    }

    public function storeBuilding(Request $r): RedirectResponse
    {
        $d = $r->validate([
            'name' => 'required|string|max:100|unique:buildings',
            'description' => 'required|string|max:1000',
        ]);

        Building::create($d + ['slug' => str($d['name'])->slug()]);

        return back()->with('success', 'Gedung ditambahkan.');
    }

    public function updateBuilding(Request $r, Building $building): RedirectResponse
    {
        $d = $r->validate([
            'name' => 'required|string|max:100|unique:buildings,name,'.$building->id,
            'description' => 'required|string|max:1000',
        ]);

        $building->update($d + ['slug' => str($d['name'])->slug()]);

        return back()->with('success', 'Gedung diperbarui.');
    }

    public function storeRoom(Request $r): RedirectResponse
    {
        $d = $this->roomData($r);
        $imagePath = $this->storeRoomPhoto($r);

        Room::create($d + [
            'slug' => str(Building::find($d['building_id'])->name.'-'.$d['name'])->slug(),
            'facilities' => ['Wi-Fi', 'Proyektor'],
            'furniture_layout' => 'fleksibel',
            'image_path' => $imagePath,
        ]);

        return back()->with('success', 'Ruangan ditambahkan.');
    }

    public function updateRoom(Request $r, Room $room): RedirectResponse
    {
        $d = $this->roomData($r, $room);

        if (
            $this->active($room) &&
            ($room->capacity != (int) $d['capacity'] ||
                $room->room_type !== $d['room_type'] ||
                $room->location_label !== ($d['location_label'] ?? null))
        ) {
            throw ValidationException::withMessages([
                'capacity' => 'Data inti tidak dapat diubah saat ada booking aktif mendatang.',
            ]);
        }

        $newImagePath = $this->storeRoomPhoto($r);
        if ($newImagePath !== null) {
            if (is_string($room->image_path) && str_starts_with($room->image_path, '/storage/rooms/')) {
                Storage::disk('public')->delete(substr($room->image_path, strlen('/storage/')));
            }
            $d['image_path'] = $newImagePath;
        }

        $room->update($d);

        return back()->with('success', 'Ruangan diperbarui.');
    }

    public function archiveBuilding(Building $building): RedirectResponse
    {
        $active = Booking::whereHas('room', fn ($q) => $q->where('building_id', $building->id))
            ->whereIn('status', ['pending', 'approved'])
            ->where('ends_at', '>', now())
            ->exists();

        if ($active) {
            throw ValidationException::withMessages([
                'archive' => 'Gedung masih memiliki booking aktif mendatang.',
            ]);
        }

        DB::transaction(fn () => [
            $building->update(['archived_at' => now()]),
            $building->rooms()->update(['archived_at' => now()]),
        ]);

        return back()->with('success', 'Gedung diarsipkan.');
    }

    public function archiveRoom(Room $room): RedirectResponse
    {
        if ($this->active($room)) {
            throw ValidationException::withMessages([
                'archive' => 'Ruangan masih memiliki booking aktif mendatang.',
            ]);
        }

        $room->update(['archived_at' => now()]);

        return back()->with('success', 'Ruangan diarsipkan.');
    }

    public function toggleBuildingMaintenance(Request $r, Building $building): RedirectResponse
    {
        $data = $r->validate([
            'is_maintenance' => 'required|boolean',
            'maintenance_reason' => 'nullable|required_if:is_maintenance,true|string|max:500',
        ]);

        $enabled = (bool) $data['is_maintenance'];
        $building->update([
            'is_maintenance' => $enabled,
            'maintenance_reason' => $enabled ? trim((string) $data['maintenance_reason']) : null,
        ]);

        return back()->with('success', $enabled ? 'Status perbaikan gedung diaktifkan.' : 'Gedung kembali aktif.');
    }

    public function toggleRoomMaintenance(Request $r, Room $room): RedirectResponse
    {
        $data = $r->validate([
            'is_maintenance' => 'required|boolean',
            'maintenance_reason' => 'nullable|required_if:is_maintenance,true|string|max:500',
        ]);

        $enabled = (bool) $data['is_maintenance'];
        $room->update([
            'is_maintenance' => $enabled,
            'maintenance_reason' => $enabled ? trim((string) $data['maintenance_reason']) : null,
        ]);

        return back()->with('success', $enabled ? 'Status perbaikan ruangan diaktifkan.' : 'Ruangan kembali aktif.');
    }

    private function renderMaster(): Response
    {
        $buildings = Building::withCount('rooms')
            ->with(['rooms' => fn ($query) => $query->orderBy('name')])
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/Master', [
            'buildings' => $buildings,
        ]);
    }

    private function active(Room $r): bool
    {
        return $r->bookings()
            ->whereIn('status', ['pending', 'approved'])
            ->where('ends_at', '>', now())
            ->exists();
    }

    /**
     * @return array{building_id: int|string, name: string, room_type: string, capacity: int|string, location_label: ?string, description: string}
     */
    private function roomData(Request $r, ?Room $room = null): array
    {
        $validated = $r->validate([
            'building_id' => 'required|exists:buildings,id',
            'name' => 'required|string|max:100',
            'room_type' => 'required|in:Ruang Diskusi,Ruang Rapat,Ruang Seminar,Ruang Serbaguna,Auditorium,Aula,Ruang VIP',
            'capacity' => 'required|integer|min:1|max:10000',
            'location_label' => 'nullable|string|max:100',
            'description' => 'required|string|max:1000',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        unset($validated['photo']);

        return $validated;
    }

    private function storeRoomPhoto(Request $r): ?string
    {
        if (! $r->hasFile('photo')) {
            return null;
        }

        $path = $r->file('photo')->store('rooms', 'public');

        return '/storage/'.$path;
    }
}

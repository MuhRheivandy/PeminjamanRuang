<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Building;
use App\Models\Room;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CatalogController extends Controller
{
    public function buildings()
    {
        return Inertia::render('Catalog/Buildings', ['buildings' => Building::whereNull('archived_at')->withCount(['rooms' => fn ($q) => $q->whereNull('archived_at')])->get()]);
    }

    public function building(Request $request, Building $building)
    {
        abort_if($building->archived_at, 404);
        $rooms = $building->rooms()->whereNull('archived_at')
            ->when($request->search, fn ($q, $v) => $q->where('name', DB::getDriverName() === 'pgsql' ? 'ilike' : 'like', "%{$v}%"))
            ->when($request->type, fn ($q, $v) => $q->where('room_type', $v))
            ->when($request->capacity, fn ($q, $v) => $q->where('capacity', '>=', (int) $v))->get();

        return Inertia::render('Catalog/Building', ['building' => $building, 'rooms' => $rooms, 'filters' => $request->only('search', 'type', 'capacity')]);
    }

    public function room(Request $request, Room $room)
    {
        abort_if($room->archived_at || $room->building->archived_at, 404);
        $date = $request->date ?: now('Asia/Jakarta')->addDay()->toDateString();

        return Inertia::render('Catalog/Room', ['room' => $room->load('building'), 'date' => $date, 'schedule' => $this->schedule($room, $date)]);
    }

    public function availability(Request $request, Room $room)
    {
        $request->validate(['date' => 'required|date_format:Y-m-d']);

        return response()->json(['schedule' => $this->schedule($room, $request->date)]);
    }

    private function schedule(Room $room, string $date)
    {
        $start = CarbonImmutable::parse($date, 'Asia/Jakarta')->startOfDay()->utc();

        return Booking::where('room_id', $room->id)->whereIn('status', ['pending', 'approved'])
            ->where('starts_at', '<', $start->addDay())->where('ends_at', '>', $start)
            ->orderBy('starts_at')->get()->map(fn ($b) => [
                'id' => $b->id, 'start' => $b->starts_at->timezone('Asia/Jakarta')->format('H:i'),
                'end' => $b->ends_at->timezone('Asia/Jakarta')->format($b->ends_at->timezone('Asia/Jakarta')->toDateString() === $date ? 'H:i' : '\2\4\:00'),
                'event_name' => $b->event_name, 'organizer_name' => $b->organizer_name, 'status' => $b->status,
            ]);
    }
}

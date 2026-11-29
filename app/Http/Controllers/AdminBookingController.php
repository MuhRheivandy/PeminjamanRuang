<?php

namespace App\Http\Controllers;

use App\Models\ApprovalLetter;
use App\Models\Booking;
use App\Models\BookingEvent;
use App\Models\Building;
use Carbon\CarbonImmutable;
use Dompdf\Dompdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class AdminBookingController extends Controller
{
    public function dashboard(Request $request)
    {
        return $this->renderDashboard($request);
    }

    public function index(Request $request)
    {
        return $this->renderDashboard($request);
    }

    private function renderDashboard(Request $request)
    {
        $bookings = Booking::with('room.building', 'user', 'events', 'letter')
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->date, fn ($q, $v) => $q->whereDate('starts_at', $v))
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $nowJakarta = CarbonImmutable::now('Asia/Jakarta');
        $dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        $dailyTrend = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = $nowJakarta->subDays($i);
            $dayStartUtc = $day->startOfDay()->utc();
            $dayEndUtc = $day->endOfDay()->utc();
            $dailyTrend[] = [
                'label' => $dayNames[$day->dayOfWeek],
                'date' => $day->toDateString(),
                'count' => Booking::whereBetween('created_at', [$dayStartUtc, $dayEndUtc])->count(),
            ];
        }

        $totalAll = Booking::count();
        $approvedAll = Booking::where('status', 'approved')->count();
        $pendingAll = Booking::where('status', 'pending')->count();
        $otherAll = max(0, $totalAll - $approvedAll - $pendingAll);

        $topRooms = Booking::selectRaw('room_id, COUNT(*) as total')
            ->groupBy('room_id')
            ->orderByDesc('total')
            ->take(3)
            ->with('room.building')
            ->get()
            ->filter(fn ($row) => $row->room !== null)
            ->map(fn ($row) => [
                'name' => $row->room->name,
                'building' => $row->room->building?->name ?? '',
                'count' => (int) $row->total,
            ])
            ->values();

        return Inertia::render('Admin/Dashboard', [
            'counts' => [
                'pending' => $pendingAll,
                'upcoming' => Booking::where('status', 'approved')->where('starts_at', '>', now())->count(),
                'today' => Booking::whereIn('status', ['pending', 'approved'])->whereDate('starts_at', today())->count(),
            ],
            'analytics' => [
                'daily_trend' => $dailyTrend,
                'status_breakdown' => [
                    'approved' => $approvedAll,
                    'pending' => $pendingAll,
                    'other' => $otherAll,
                    'total' => $totalAll,
                ],
                'top_rooms' => $topRooms,
            ],
            'bookings' => $bookings,
            'filters' => $request->only('status', 'date'),
        ]);
    }

    public function show(Booking $booking)
    {
        return Inertia::render('Bookings/Show', ['booking' => $booking->load('room.building', 'events', 'letter', 'user'), 'admin' => true]);
    }

    public function schedule(Request $request)
    {
        $date = $request->date ?: now('Asia/Jakarta')->toDateString();
        $start = CarbonImmutable::parse($date, 'Asia/Jakarta')->startOfDay()->utc();
        $items = Booking::with('room.building', 'user', 'events', 'letter')
            ->whereIn('status', ['pending', 'approved'])
            ->where('starts_at', '<', $start->addDay())
            ->where('ends_at', '>', $start)
            ->when($request->building, fn ($q, $v) => $q->whereHas('room', fn ($r) => $r->where('building_id', $v)))
            ->when($request->room, fn ($q, $v) => $q->where('room_id', $v))
            ->orderBy('starts_at')
            ->get()
            ->map(function (Booking $b) {
                $startLocal = $b->starts_at->timezone('Asia/Jakarta');
                $endLocal = $b->ends_at->timezone('Asia/Jakarta');

                return [
                    'id' => $b->id,
                    'reference' => $b->reference,
                    'event_name' => $b->event_name,
                    'event_description' => $b->event_description,
                    'organizer_name' => $b->organizer_name,
                    'applicant_name' => $b->applicant_name,
                    'identity_number' => $b->identity_number,
                    'phone' => $b->phone,
                    'participant_count' => $b->participant_count,
                    'status' => $b->status,
                    'rejection_reason' => $b->rejection_reason,
                    'cancellation_reason' => $b->cancellation_reason,
                    'starts_at' => $b->starts_at,
                    'ends_at' => $b->ends_at,
                    'start_time' => $startLocal->format('H:i'),
                    'end_time' => $endLocal->isStartOfDay() ? '24:00' : $endLocal->format('H:i'),
                    'events' => $b->events,
                    'letter' => $b->letter,
                    'room' => [
                        'id' => $b->room->id,
                        'name' => $b->room->name,
                        'building' => [
                            'id' => $b->room->building->id,
                            'name' => $b->room->building->name,
                        ],
                    ],
                ];
            });

        $buildings = Building::whereNull('archived_at')
            ->with(['rooms' => fn ($q) => $q->whereNull('archived_at')->orderBy('name')])
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/Schedule', [
            'bookings' => $items,
            'date' => $date,
            'building' => $request->building,
            'room' => $request->room,
            'buildings' => $buildings,
        ]);
    }

    public function approve(Request $request, Booking $booking)
    {
        DB::transaction(function () use ($request, $booking) {
            $locked = Booking::lockForUpdate()->with('room.building', 'user')->findOrFail($booking->id);
            abort_unless($locked->status === 'pending' && $locked->starts_at->isFuture(), 409);
            $year = now('Asia/Jakarta')->year;
            DB::table('letter_sequences')->insertOrIgnore(['year' => $year, 'last_number' => 0]);
            $sequence = DB::table('letter_sequences')->where('year', $year)->lockForUpdate()->first();
            $number = $sequence->last_number + 1;
            DB::table('letter_sequences')->where('year', $year)->update(['last_number' => $number]);
            $roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][now('Asia/Jakarta')->month - 1];
            $letterNumber = str_pad($number, 4, '0', STR_PAD_LEFT)."/RK/{$roman}/{$year}";
            $locked->update(['status' => 'approved', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);
            $snapshot = ['reference' => $locked->reference, 'letter_number' => $letterNumber, 'applicant_name' => $locked->applicant_name, 'identity_number' => $locked->identity_number, 'phone' => $locked->phone, 'organizer_name' => $locked->organizer_name, 'event_name' => $locked->event_name, 'event_description' => $locked->event_description, 'participant_count' => $locked->participant_count, 'building' => $locked->room->building->name, 'room' => $locked->room->name, 'date' => $locked->starts_at->timezone('Asia/Jakarta')->translatedFormat('l, d F Y'), 'time' => $locked->starts_at->timezone('Asia/Jakarta')->format('H.i').'–'.($locked->ends_at->timezone('Asia/Jakarta')->isStartOfDay() ? '24.00' : $locked->ends_at->timezone('Asia/Jakarta')->format('H.i')).' WIB', 'admin' => $request->user()->name, 'issued_at' => now('Asia/Jakarta')->translatedFormat('d F Y H.i').' WIB'];
            $letter = ApprovalLetter::create(['booking_id' => $locked->id, 'letter_number' => $letterNumber, 'issued_by' => $request->user()->id, 'issued_at' => now(), 'snapshot' => $snapshot, 'generation_status' => 'queued']);
            BookingEvent::create(['booking_id' => $locked->id, 'actor_id' => $request->user()->id, 'action' => 'approved', 'from_status' => 'pending', 'to_status' => 'approved']);
            $this->generatePdf($letter, $locked);
        }, 3);

        return back()->with('success', 'Pengajuan disetujui dan surat berhasil diterbitkan.');
    }

    public function reject(Request $request, Booking $booking)
    {
        $data = $request->validate(['reason' => 'required|string|min:5|max:1000']);
        DB::transaction(function () use ($request, $booking, $data) {
            $locked = Booking::lockForUpdate()->findOrFail($booking->id);
            abort_unless($locked->status === 'pending' && $locked->starts_at->isFuture(), 409);
            $locked->update(['status' => 'rejected', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now(), 'rejection_reason' => $data['reason']]);
            BookingEvent::create(['booking_id' => $locked->id, 'actor_id' => $request->user()->id, 'action' => 'rejected', 'from_status' => 'pending', 'to_status' => 'rejected', 'reason' => $data['reason']]);
        });

        return back()->with('success', 'Pengajuan ditolak.');
    }

    public function cancel(Request $request, Booking $booking)
    {
        $data = $request->validate(['reason' => 'required|string|min:5|max:1000']);
        DB::transaction(function () use ($request, $booking, $data) {
            $locked = Booking::lockForUpdate()->findOrFail($booking->id);
            abort_unless(in_array($locked->status, ['pending', 'approved']) && $locked->starts_at->isFuture(), 409);
            $from = $locked->status;
            $locked->update(['status' => 'cancelled', 'cancelled_by' => $request->user()->id, 'cancelled_at' => now(), 'cancellation_reason' => $data['reason']]);
            $locked->letter?->update(['invalidated_at' => now()]);
            BookingEvent::create(['booking_id' => $locked->id, 'actor_id' => $request->user()->id, 'action' => 'cancelled', 'from_status' => $from, 'to_status' => 'cancelled', 'reason' => $data['reason']]);
        });

        return back()->with('success', 'Pengajuan dibatalkan.');
    }

    private function generatePdf(ApprovalLetter $letter, Booking $booking): void
    {
        try {
            $dompdf = new Dompdf(['isRemoteEnabled' => false, 'defaultFont' => 'DejaVu Sans']);
            $dompdf->loadHtml(view('pdf.approval', ['data' => $letter->snapshot, 'signature' => base64_encode(Storage::disk('private')->get($booking->signature_path))])->render());
            $dompdf->setPaper('A4');
            $dompdf->render();
            $bytes = $dompdf->output();
            $path = "letters/{$booking->reference}.pdf";
            Storage::disk('private')->put($path, $bytes);
            $letter->update(['generation_status' => 'ready', 'pdf_path' => $path, 'pdf_sha256' => hash('sha256', $bytes)]);
        } catch (\Throwable $e) {
            report($e);
            $letter->update(['generation_status' => 'failed']);
        }
    }
}

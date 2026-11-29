<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\BookingEvent;
use App\Models\Room;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $items = Booking::with('room.building')->where('user_id', $request->user()->id)
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))->latest()->paginate(10)->withQueryString();

        return Inertia::render('Bookings/Index', ['bookings' => $items, 'filters' => $request->only('status')]);
    }

    public function create(Request $request)
    {
        $room = Room::with('building')->whereNull('archived_at')->findOrFail($request->integer('room'));

        return Inertia::render('Bookings/Form', ['room' => $room, 'prefill' => $request->only('date', 'start', 'end'), 'requestKey' => (string) str()->uuid()]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request, true);
        $existing = Booking::where('user_id', $request->user()->id)->where('request_key', $data['request_key'])->first();
        if ($existing) {
            return redirect()->route('bookings.show', $existing)->with('success', 'Pengajuan sudah diterima sebelumnya.');
        }
        [$start,$end] = $this->times($data);
        $signaturePath = $this->saveSignature($request);
        $logoPath = $request->file('logo') ? $this->saveUploadedImage($request->file('logo'), 'booking-logos') : null;
        $ktmPath = $request->file('ktm') ? $this->saveUploadedImage($request->file('ktm'), 'booking-ktms') : null;
        try {
            $booking = DB::transaction(function () use ($request, $data, $start, $end, $signaturePath, $logoPath, $ktmPath) {
                $room = Room::lockForUpdate()->with('building')->findOrFail($data['room_id']);
                $this->assertAvailable($room, $start, $end, $data['participant_count']);
                $booking = Booking::create(array_merge($this->bookingData($data), [
                    'reference' => 'TMP-'.str()->uuid(), 'user_id' => $request->user()->id, 'starts_at' => $start, 'ends_at' => $end,
                    'signature_path' => $signaturePath, 'logo_path' => $logoPath, 'ktm_path' => $ktmPath, 'consent_at' => now(), 'status' => 'pending',
                ]));
                $booking->update(['reference' => 'RKP-'.$start->timezone('Asia/Jakarta')->year.'-'.str_pad($booking->id, 6, '0', STR_PAD_LEFT)]);
                BookingEvent::create(['booking_id' => $booking->id, 'actor_id' => $request->user()->id, 'action' => 'submitted', 'to_status' => 'pending']);

                return $booking;
            }, 3);
        } catch (\Throwable $e) {
            Storage::disk('private')->delete(array_filter([$signaturePath, $logoPath, $ktmPath]));
            if ($e instanceof ValidationException) {
                throw $e;
            }
            if (str_contains($e->getMessage(), 'bookings_no_overlap')) {
                throw ValidationException::withMessages(['start' => 'Slot baru saja diambil. Pilih waktu lain.']);
            }
            throw $e;
        }

        return redirect()->route('bookings.show', $booking)->with('success', 'Pengajuan berhasil dikirim dan slot telah ditahan.');
    }

    public function show(Request $request, Booking $booking)
    {
        $this->authorizeView($request, $booking);

        return Inertia::render('Bookings/Show', ['booking' => $booking->load('room.building', 'events', 'letter', 'user')]);
    }

    public function edit(Request $request, Booking $booking)
    {
        $this->authorizeOwner($request, $booking);
        abort_unless($booking->status === 'pending' && $booking->starts_at->isFuture(), 403);

        return Inertia::render('Bookings/Form', ['booking' => $booking->load('room.building'), 'room' => $booking->room->load('building'), 'requestKey' => $booking->request_key]);
    }

    public function update(Request $request, Booking $booking)
    {
        $this->authorizeOwner($request, $booking);
        $data = $this->validated($request, true);
        [$start,$end] = $this->times($data);
        $newSignature = $this->saveSignature($request);
        $oldSignature = $booking->signature_path;
        $newKtm = $request->file('ktm') ? $this->saveUploadedImage($request->file('ktm'), 'booking-ktms') : null;
        $oldKtm = $booking->ktm_path;
        DB::transaction(function () use ($request, $booking, $data, $start, $end, $newSignature, $newKtm) {
            $locked = Booking::lockForUpdate()->findOrFail($booking->id);
            abort_unless($locked->status === 'pending' && $locked->starts_at->isFuture(), 409);
            $ids = collect([$locked->room_id, (int) $data['room_id']])->unique()->sort();
            Room::whereIn('id', $ids)->orderBy('id')->lockForUpdate()->get();
            $room = Room::findOrFail($data['room_id']);
            $this->assertAvailable($room, $start, $end, $data['participant_count'], $locked->id);
            $payload = array_merge($this->bookingData($data), ['starts_at' => $start, 'ends_at' => $end, 'signature_path' => $newSignature, 'consent_at' => now(), 'revision' => $locked->revision + 1]);
            if ($newKtm) {
                $payload['ktm_path'] = $newKtm;
            }
            $locked->update($payload);
            BookingEvent::create(['booking_id' => $locked->id, 'actor_id' => $request->user()->id, 'action' => 'edited', 'from_status' => 'pending', 'to_status' => 'pending']);
        }, 3);
        Storage::disk('private')->delete(array_filter([$oldSignature, $newKtm ? $oldKtm : null]));

        return redirect()->route('bookings.show', $booking)->with('success', 'Pengajuan diperbarui.');
    }

    public function cancel(Request $request, Booking $booking)
    {
        $this->authorizeOwner($request, $booking);
        DB::transaction(function () use ($request, $booking) {
            $locked = Booking::lockForUpdate()->findOrFail($booking->id);
            abort_unless($locked->status === 'pending' && $locked->starts_at->isFuture(), 409);
            $locked->update(['status' => 'cancelled', 'cancelled_by' => $request->user()->id, 'cancelled_at' => now(), 'cancellation_reason' => 'Dibatalkan oleh peminjam']);
            BookingEvent::create(['booking_id' => $locked->id, 'actor_id' => $request->user()->id, 'action' => 'cancelled', 'from_status' => 'pending', 'to_status' => 'cancelled']);
        });

        return back()->with('success', 'Pengajuan dibatalkan.');
    }

    public function signature(Request $request, Booking $booking)
    {
        $this->authorizeView($request, $booking);

        return Storage::disk('private')->response($booking->signature_path);
    }

    public function ktm(Request $request, Booking $booking)
    {
        $this->authorizeView($request, $booking);
        abort_unless($booking->ktm_path, 404);

        return Storage::disk('private')->response($booking->ktm_path);
    }

    public function letter(Request $request, Booking $booking)
    {
        $this->authorizeView($request, $booking);
        $letter = $booking->letter;
        abort_unless($booking->status === 'approved' && $letter?->generation_status === 'ready' && ! $letter->invalidated_at, 404);

        return Storage::disk('private')->download($letter->pdf_path, "surat-{$booking->reference}.pdf");
    }

    private function validated(Request $request, bool $signature): array
    {
        return $request->validate([
            'room_id' => 'required|integer|exists:rooms,id', 'date' => 'required|date_format:Y-m-d', 'start' => 'required|date_format:H:i', 'end' => ['required', 'regex:/^(?:[01]\d|2[0-3]):[03]0$|^24:00$/'],
            'event_name' => 'required|string|min:5|max:150', 'event_description' => 'required|string|min:20|max:3000', 'participant_count' => 'required|integer|min:1',
            'applicant_name' => 'required|string|max:255', 'identity_number' => 'required|string|max:100', 'phone' => 'required|string|max:30', 'organizer_name' => 'required|string|max:255',
            'request_key' => 'required|uuid', 'consent' => 'accepted', 'signature' => ($signature ? 'required_without:signature_data|' : '').'file|mimes:png,jpg,jpeg|max:2048',
            'signature_data' => ($signature ? 'required_without:signature|' : '').'nullable|string', 'logo' => 'nullable|file|mimes:png,jpg,jpeg,webp|max:2048',
            'ktm' => 'nullable|file|mimes:png,jpg,jpeg,webp|max:2048',
        ]);
    }

    private function times(array $data): array
    {
        $start = CarbonImmutable::createFromFormat('Y-m-d H:i', $data['date'].' '.$data['start'], 'Asia/Jakarta');
        $end = $data['end'] === '24:00' ? CarbonImmutable::parse($data['date'], 'Asia/Jakarta')->addDay() : CarbonImmutable::createFromFormat('Y-m-d H:i', $data['date'].' '.$data['end'], 'Asia/Jakarta');
        $errors = [];
        $minStart = CarbonImmutable::now('Asia/Jakarta')->addDay()->startOfDay();
        if ($start->lt($minStart)) {
            $errors['date'] = 'Pengajuan peminjaman minimal H-1 (paling cepat untuk besok).';
        }
        if ($start->format('H:i') < '05:00' || $start->format('H:i') > '21:30') {
            $errors['start'] = 'Jam operasional mulai 05.00–21.30.';
        }
        $minutes = $start->diffInMinutes($end, false);
        if ($minutes < 30 || $minutes % 30 !== 0) {
            $errors['end'] = 'Durasi minimal 30 menit dan kelipatan 30 menit.';
        }
        $latestEnd = CarbonImmutable::createFromFormat('Y-m-d H:i', $data['date'].' 22:00', 'Asia/Jakarta');
        if ($end->gt($latestEnd)) {
            $errors['end'] = 'Akhir maksimal pukul 22.00.';
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        return [$start->utc(), $end->utc()];
    }

    private function assertAvailable(Room $room, $start, $end, int $participants, ?int $ignore = null): void
    {
        if ($room->archived_at || $room->building->archived_at) {
            throw ValidationException::withMessages(['room_id' => 'Ruangan tidak aktif.']);
        }
        if ($room->building->is_maintenance) {
            $reason = $room->building->maintenance_reason ?: 'Gedung sedang dalam perbaikan.';
            throw ValidationException::withMessages(['room_id' => "Gedung tidak tersedia sementara: {$reason}"]);
        }
        if ($room->is_maintenance) {
            $reason = $room->maintenance_reason ?: 'Ruangan sedang dalam perbaikan.';
            throw ValidationException::withMessages(['room_id' => "Ruangan tidak tersedia sementara: {$reason}"]);
        }
        if ($participants > $room->capacity) {
            throw ValidationException::withMessages(['participant_count' => "Kapasitas maksimal {$room->capacity} orang."]);
        }
        Booking::where('room_id', $room->id)->where('status', 'pending')->where('starts_at', '<=', now())->update(['status' => 'expired']);
        $conflict = Booking::where('room_id', $room->id)->whereIn('status', ['pending', 'approved'])->where('starts_at', '<', $end)->where('ends_at', '>', $start)->when($ignore, fn ($q) => $q->whereKeyNot($ignore))->exists();
        if ($conflict) {
            throw ValidationException::withMessages(['start' => 'Waktu bertabrakan dengan pengajuan aktif lain.']);
        }
    }

    private function saveSignature(Request $request): string
    {
        if ($request->file('signature')) {
            return $this->saveUploadedImage($request->file('signature'), 'signatures');
        }
        $raw = preg_replace('#^data:image/(png|jpeg);base64,#', '', $request->signature_data);
        $bytes = base64_decode($raw, true);

        return $this->saveImageBytes($bytes, 'signatures', 'signature');
    }

    private function saveUploadedImage($file, string $directory): string
    {
        $field = match ($directory) {
            'signatures' => 'signature',
            'booking-ktms' => 'ktm',
            default => 'logo',
        };

        return $this->saveImageBytes(file_get_contents($file->getRealPath()), $directory, $field);
    }

    private function saveImageBytes($bytes, string $directory, string $field): string
    {
        $info = $bytes ? @getimagesizefromstring($bytes) : false;
        if (! $info || strlen($bytes) > 2097152 || $info[0] > 4096 || $info[1] > 4096) {
            throw ValidationException::withMessages([$field => 'Gambar tidak valid, terlalu besar, atau dimensinya melebihi 4096 px.']);
        }
        $image = @imagecreatefromstring($bytes);
        if (! $image) {
            throw ValidationException::withMessages([$field => 'Gambar tidak dapat diproses.']);
        }
        imagealphablending($image, false);
        imagesavealpha($image, true);
        ob_start();
        imagepng($image, null, 8);
        $clean = ob_get_clean();
        imagedestroy($image);
        $path = $directory.'/'.str()->uuid().'.png';
        Storage::disk('private')->put($path, $clean);

        return $path;
    }

    private function bookingData(array $data): array
    {
        return collect($data)->only(['room_id', 'event_name', 'event_description', 'participant_count', 'applicant_name', 'identity_number', 'phone', 'organizer_name', 'request_key'])->all();
    }

    private function authorizeOwner(Request $request, Booking $booking): void
    {
        abort_unless($booking->user_id === $request->user()->id, 403);
    }

    private function authorizeView(Request $request, Booking $booking): void
    {
        abort_unless($request->user()->isAdmin() || $booking->user_id === $request->user()->id, 403);
    }
}

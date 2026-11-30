<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Building;
use App\Models\Room;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class RuangKampusTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_cannot_choose_admin_role(): void
    {
        $this->post('/register', ['name' => 'Borrower', 'email' => 'borrower@example.test', 'password' => 'Password!1', 'password_confirmation' => 'Password!1', 'role' => 'admin']);
        $this->assertDatabaseHas('users', ['email' => 'borrower@example.test', 'role' => 'borrower']);
    }

    public function test_borrower_cannot_open_another_users_booking_or_admin(): void
    {
        [$room,$owner] = $this->fixtures();
        $other = User::factory()->create();
        $booking = $this->booking($room, $owner, '08:00', '09:00');
        $this->actingAs($other)->get(route('bookings.show', $booking))->assertForbidden();
        $this->actingAs($other)->post(route('admin.bookings.approve', $booking))->assertForbidden();
    }

    public function test_overlap_is_rejected_but_adjacent_interval_is_allowed(): void
    {
        Storage::fake('private');
        [$room,$user] = $this->fixtures();
        $date = now('Asia/Jakarta')->addDays(2)->toDateString();
        $this->actingAs($user)->post(route('bookings.store'), $this->payload($room, $date, '08:00', '10:00'))->assertRedirect();
        $this->actingAs($user)->post(route('bookings.store'), $this->payload($room, $date, '09:00', '11:00'))->assertSessionHasErrors('start');
        $this->actingAs($user)->post(route('bookings.store'), $this->payload($room, $date, '10:00', '11:00'))->assertRedirect();
        $this->assertDatabaseCount('bookings', 2);
    }

    public function test_admin_approval_creates_one_private_pdf_and_sanitized_schedule_hides_identity(): void
    {
        Storage::fake('private');
        [$room,$owner] = $this->fixtures();
        $booking = $this->booking($room, $owner, '08:00', '09:00');
        $image = UploadedFile::fake()->image('signature.png', 300, 100);
        Storage::disk('private')->put('signatures/test.png', file_get_contents($image->getRealPath()));
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->post(route('admin.bookings.approve', $booking))->assertRedirect();
        $booking->refresh();
        $this->assertSame('approved', $booking->status);
        $this->assertSame('ready', $booking->letter->generation_status);
        Storage::disk('private')->assertExists($booking->letter->pdf_path);

        $date = $booking->starts_at->timezone('Asia/Jakarta')->toDateString();
        $response = $this->actingAs($owner)->getJson(route('rooms.availability', ['room' => $room, 'date' => $date]));
        $response->assertOk()->assertJsonMissing(['phone' => $owner->phone])->assertJsonMissing(['identity_number' => '12001']);
    }

    public function test_admin_can_upload_and_replace_room_photo(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);
        $building = Building::create(['name' => 'Cacuk', 'slug' => 'cacuk', 'description' => 'Demo']);

        $this->actingAs($admin)->post(route('admin.rooms.store'), [
            'building_id' => $building->id,
            'name' => 'Ruang Melati',
            'room_type' => 'Ruang Rapat',
            'capacity' => 25,
            'location_label' => 'Lantai 2',
            'description' => 'Ruang rapat nyaman.',
            'photo' => UploadedFile::fake()->image('melati.jpg', 800, 600),
        ])->assertRedirect();

        $room = Room::where('name', 'Ruang Melati')->firstOrFail();
        $this->assertNotNull($room->image_path);
        $this->assertStringStartsWith('/storage/rooms/', $room->image_path);
        $firstRelative = substr($room->image_path, strlen('/storage/'));
        Storage::disk('public')->assertExists($firstRelative);

        $this->actingAs($admin)->patch(route('admin.rooms.update', $room), [
            'building_id' => $building->id,
            'name' => 'Ruang Melati',
            'room_type' => 'Ruang Rapat',
            'capacity' => 25,
            'location_label' => 'Lantai 2',
            'description' => 'Ruang rapat diperbarui.',
            'photo' => UploadedFile::fake()->image('melati-baru.png', 800, 600),
        ])->assertRedirect();

        $room->refresh();
        $secondRelative = substr($room->image_path, strlen('/storage/'));
        $this->assertNotSame($firstRelative, $secondRelative);
        Storage::disk('public')->assertMissing($firstRelative);
        Storage::disk('public')->assertExists($secondRelative);
    }

    public function test_same_day_booking_is_rejected_by_h_minus_1_rule(): void
    {
        Storage::fake('private');
        [$room, $user] = $this->fixtures();
        $today = now('Asia/Jakarta')->toDateString();
        $tomorrow = now('Asia/Jakarta')->addDay()->toDateString();

        $this->actingAs($user)
            ->post(route('bookings.store'), $this->payload($room, $today, '20:00', '21:00'))
            ->assertSessionHasErrors('date');

        $this->actingAs($user)
            ->post(route('bookings.store'), $this->payload($room, $tomorrow, '08:00', '09:00'))
            ->assertRedirect();
    }

    public function test_google_login_requires_existing_account_and_google_register_creates_one(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
        ]);

        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'fake-token']),
            'https://www.googleapis.com/oauth2/v3/userinfo' => Http::response([
                'sub' => 'google-sub-123',
                'email' => 'mahasiswa@gmail.com',
                'name' => 'Mahasiswa Google',
            ]),
        ]);

        // Unregistered Google login must be rejected
        $this->withSession(['google_oauth_state' => 'state-1', 'google_oauth_mode' => 'login'])
            ->get(route('auth.google.callback', ['code' => 'abc', 'state' => 'state-1']))
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');
        $this->assertGuest();

        // Register with Google creates borrower account and redirects to login
        $this->withSession(['google_oauth_state' => 'state-2', 'google_oauth_mode' => 'register'])
            ->get(route('auth.google.callback', ['code' => 'abc', 'state' => 'state-2']))
            ->assertRedirect(route('login'))
            ->assertSessionHas('status');
        $this->assertGuest();
        $this->assertDatabaseHas('users', [
            'email' => 'mahasiswa@gmail.com',
            'google_id' => 'google-sub-123',
            'role' => 'borrower',
        ]);

        // Now logging in with that registered Google account succeeds
        $this->withSession(['google_oauth_state' => 'state-3', 'google_oauth_mode' => 'login'])
            ->get(route('auth.google.callback', ['code' => 'abc', 'state' => 'state-3']))
            ->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticated();
    }

    public function test_admin_maintenance_locks_booking_while_archive_hides_from_borrower(): void
    {
        Storage::fake('private');
        [$room, $borrower] = $this->fixtures();
        $admin = User::factory()->create(['role' => 'admin']);
        $tomorrow = now('Asia/Jakarta')->addDay()->toDateString();

        // Enable maintenance on room
        $this->actingAs($admin)
            ->post(route('admin.rooms.maintenance', $room), [
                'is_maintenance' => true,
                'maintenance_reason' => 'Perbaikan AC dan proyektor',
            ])
            ->assertRedirect();

        $room->refresh();
        $this->assertTrue($room->is_maintenance);

        // Room is still visible in borrower catalog, but booking is blocked
        $this->actingAs($borrower)->get(route('rooms.show', $room))->assertOk();
        $this->actingAs($borrower)
            ->post(route('bookings.store'), $this->payload($room, $tomorrow, '08:00', '09:00'))
            ->assertSessionHasErrors('room_id');

        // Re-activate room -> booking succeeds
        $this->actingAs($admin)
            ->post(route('admin.rooms.maintenance', $room), ['is_maintenance' => false])
            ->assertRedirect();

        $this->actingAs($borrower)
            ->post(route('bookings.store'), $this->payload($room, $tomorrow, '08:00', '09:00'))
            ->assertRedirect();

        // Archiving another room without active bookings hides it from borrower (404)
        $idleRoom = Room::create([
            'building_id' => $room->building_id,
            'name' => 'Ruang Arsip Demo',
            'slug' => 'cacuk-ruang-arsip-demo',
            'room_type' => 'Ruang Diskusi',
            'capacity' => 10,
            'description' => 'Demo',
            'facilities' => [],
            'furniture_layout' => 'diskusi',
        ]);

        $this->actingAs($admin)->post(route('admin.rooms.archive', $idleRoom))->assertRedirect();
        $this->actingAs($borrower)->get(route('rooms.show', $idleRoom))->assertNotFound();
    }

    private function fixtures(): array
    {
        $building = Building::create(['name' => 'Cacuk', 'slug' => 'cacuk', 'description' => 'Demo']);
        $room = Room::create(['building_id' => $building->id, 'name' => 'Ruang Akasia', 'slug' => 'cacuk-ruang-akasia', 'room_type' => 'Ruang Rapat', 'capacity' => 15, 'description' => 'Demo', 'facilities' => [], 'furniture_layout' => 'rapat']);

        return [$room, User::factory()->create(['identity_number' => '12001', 'phone' => '08123'])];
    }

    private function booking(Room $room, User $user, string $start, string $end): Booking
    {
        $date = now('Asia/Jakarta')->addDays(2)->toDateString();

        return Booking::create(['reference' => 'RKP-TEST-'.Str::random(5), 'user_id' => $user->id, 'room_id' => $room->id, 'status' => 'pending', 'starts_at' => "{$date} {$start}:00+07", 'ends_at' => "{$date} {$end}:00+07", 'applicant_name' => $user->name, 'identity_number' => '12001', 'phone' => '08123', 'organizer_name' => 'Unit', 'event_name' => 'Rapat kegiatan', 'event_description' => 'Deskripsi rapat kegiatan yang cukup panjang.', 'participant_count' => 10, 'signature_path' => 'signatures/test.png', 'terms_version' => '2026-11', 'consent_at' => now(), 'request_key' => Str::uuid()]);
    }

    private function payload(Room $room, string $date, string $start, string $end): array
    {
        return ['room_id' => $room->id, 'date' => $date, 'start' => $start, 'end' => $end, 'event_name' => 'Rapat kegiatan', 'event_description' => 'Deskripsi rapat kegiatan yang cukup panjang.', 'participant_count' => 10, 'applicant_name' => 'Peminjam', 'identity_number' => '12001', 'phone' => '08123', 'organizer_name' => 'Unit Demo', 'request_key' => (string) Str::uuid(), 'consent' => '1', 'signature' => UploadedFile::fake()->image('signature.png', 300, 100)];
    }
}

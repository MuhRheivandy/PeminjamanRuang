<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Models\Booking;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => session('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account after verifying their password.
     *
     * @throws ValidationException
     */
    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->isAdmin()) {
            throw ValidationException::withMessages([
                'password' => 'Akun admin tidak dapat dihapus melalui halaman profil.',
            ]);
        }

        $request->validate([
            'password' => ['required', 'current_password'],
        ], [
            'password.required' => 'Masukkan kata sandi Anda untuk mengonfirmasi penghapusan akun.',
            'password.current_password' => 'Kata sandi yang Anda masukkan tidak sesuai.',
        ]);

        $hasActiveBooking = Booking::query()
            ->where('user_id', $user->id)
            ->whereIn('status', ['pending', 'approved'])
            ->where('ends_at', '>', now())
            ->exists();

        if ($hasActiveBooking) {
            throw ValidationException::withMessages([
                'password' => 'Batalkan terlebih dahulu pengajuan ruangan yang masih aktif sebelum menghapus akun.',
            ]);
        }

        Auth::logout();

        DB::transaction(function () use ($user): void {
            $bookingIds = DB::table('bookings')
                ->where('user_id', $user->id)
                ->pluck('id');

            if ($bookingIds->isNotEmpty()) {
                DB::table('approval_letters')->whereIn('booking_id', $bookingIds)->delete();
                DB::table('booking_events')->whereIn('booking_id', $bookingIds)->delete();
                DB::table('bookings')->whereIn('id', $bookingIds)->delete();
            }

            DB::table('booking_events')->where('actor_id', $user->id)->update(['actor_id' => null]);
            DB::table('audit_logs')->where('actor_id', $user->id)->update(['actor_id' => null]);
            DB::table('oauth_accounts')->where('user_id', $user->id)->delete();
            DB::table('password_reset_otps')->where('email', $user->email)->delete();

            $user->delete();
        });

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/')
            ->with('status', 'Akun Anda telah berhasil dihapus secara permanen.');
    }
}

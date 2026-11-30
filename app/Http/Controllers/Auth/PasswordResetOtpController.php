<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\PasswordResetOtpNotification;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetOtpController extends Controller
{
    private const OTP_EXPIRY_MINUTES = 10;

    private const RESEND_COOLDOWN_SECONDS = 60;

    private const MAX_ATTEMPTS = 5;

    /**
     * Display the 3-step OTP password reset view.
     */
    public function create(Request $request): Response
    {
        $email = $request->session()->get('password_reset_otp.email');
        $resetToken = $request->session()->get('password_reset_otp.token');

        $step = 'email';
        $resendAvailableIn = 0;

        if (is_string($email) && $email !== '') {
            $record = DB::table('password_reset_otps')
                ->where('email', $email)
                ->first();

            if (! $record || Carbon::parse($record->expires_at)->isPast()) {
                $request->session()->forget('password_reset_otp');
                $email = null;
            } else {
                $secondsSinceLastSent = (int) Carbon::parse($record->last_sent_at)->diffInSeconds(now(), false);
                $resendAvailableIn = max(0, self::RESEND_COOLDOWN_SECONDS - $secondsSinceLastSent);

                if (
                    is_string($resetToken)
                    && $record->verified_at !== null
                    && is_string($record->reset_token)
                    && hash_equals($record->reset_token, hash('sha256', $resetToken))
                ) {
                    $step = 'reset';
                } else {
                    $step = 'otp';
                }
            }
        }

        return Inertia::render('Auth/ForgotPassword', [
            'step' => $step,
            'email' => $email ?? '',
            'resendAvailableIn' => $resendAvailableIn,
            'status' => session('status'),
        ]);
    }

    /**
     * Send or resend a 6-digit OTP to the user's email address.
     *
     * @throws ValidationException
     */
    public function sendOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
        ]);

        $email = Str::lower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => ['Email tersebut belum terdaftar di RuangKampus.'],
            ]);
        }

        $existing = DB::table('password_reset_otps')
            ->where('email', $email)
            ->first();

        if ($existing) {
            $elapsed = (int) Carbon::parse($existing->last_sent_at)->diffInSeconds(now(), false);
            $remaining = self::RESEND_COOLDOWN_SECONDS - $elapsed;

            if ($remaining > 0) {
                $request->session()->put('password_reset_otp.email', $email);

                throw ValidationException::withMessages([
                    'email' => ["Tunggu {$remaining} detik sebelum mengirim ulang kode OTP."],
                ]);
            }
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $now = now();

        DB::table('password_reset_otps')->updateOrInsert(
            ['email' => $email],
            [
                'otp_hash' => Hash::make($code),
                'attempts' => 0,
                'expires_at' => $now->copy()->addMinutes(self::OTP_EXPIRY_MINUTES),
                'verified_at' => null,
                'reset_token' => null,
                'last_sent_at' => $now,
                'created_at' => $existing ? $existing->created_at : $now,
                'updated_at' => $now,
            ],
        );

        $user->notify(new PasswordResetOtpNotification($code, self::OTP_EXPIRY_MINUTES));

        $request->session()->put('password_reset_otp', [
            'email' => $email,
            'token' => null,
        ]);

        return redirect()
            ->route('password.request')
            ->with('status', 'Kode OTP 6 digit telah dikirim ke email Anda. Berlaku selama 10 menit.');
    }

    /**
     * Verify the 6-digit OTP code.
     *
     * @throws ValidationException
     */
    public function verifyOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'digits:6'],
        ], [
            'code.required' => 'Masukkan kode OTP 6 digit.',
            'code.digits' => 'Kode OTP harus terdiri dari 6 angka.',
        ]);

        $email = $request->session()->get('password_reset_otp.email');

        if (! is_string($email) || $email === '') {
            return redirect()
                ->route('password.request')
                ->withErrors(['email' => 'Sesi verifikasi berakhir. Silakan masukkan email Anda kembali.']);
        }

        $record = DB::table('password_reset_otps')
            ->where('email', $email)
            ->first();

        if (! $record || Carbon::parse($record->expires_at)->isPast()) {
            DB::table('password_reset_otps')->where('email', $email)->delete();
            $request->session()->forget('password_reset_otp');

            return redirect()
                ->route('password.request')
                ->withErrors(['email' => 'Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode baru.']);
        }

        if (! Hash::check($validated['code'], $record->otp_hash)) {
            $attempts = $record->attempts + 1;

            if ($attempts >= self::MAX_ATTEMPTS) {
                DB::table('password_reset_otps')->where('email', $email)->delete();
                $request->session()->forget('password_reset_otp');

                return redirect()
                    ->route('password.request')
                    ->withErrors(['email' => 'Terlalu banyak percobaan kode OTP salah. Silakan kirim kode baru.']);
            }

            DB::table('password_reset_otps')
                ->where('email', $email)
                ->update([
                    'attempts' => $attempts,
                    'updated_at' => now(),
                ]);

            $remaining = self::MAX_ATTEMPTS - $attempts;

            throw ValidationException::withMessages([
                'code' => ["Kode OTP tidak sesuai. Sisa percobaan: {$remaining}."],
            ]);
        }

        $plainToken = Str::random(64);

        DB::table('password_reset_otps')
            ->where('email', $email)
            ->update([
                'verified_at' => now(),
                'reset_token' => hash('sha256', $plainToken),
                'expires_at' => now()->addMinutes(self::OTP_EXPIRY_MINUTES),
                'updated_at' => now(),
            ]);

        $request->session()->put('password_reset_otp', [
            'email' => $email,
            'token' => $plainToken,
        ]);

        return redirect()
            ->route('password.request')
            ->with('status', 'Kode OTP terverifikasi. Silakan buat kata sandi baru Anda.');
    }

    /**
     * Save the new password after OTP verification.
     *
     * @throws ValidationException
     */
    public function resetPassword(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $email = $request->session()->get('password_reset_otp.email');
        $plainToken = $request->session()->get('password_reset_otp.token');

        if (! is_string($email) || ! is_string($plainToken)) {
            return redirect()
                ->route('password.request')
                ->withErrors(['email' => 'Sesi atur ulang kata sandi telah berakhir. Silakan ulangi dari awal.']);
        }

        $record = DB::table('password_reset_otps')
            ->where('email', $email)
            ->first();

        if (
            ! $record
            || $record->verified_at === null
            || ! is_string($record->reset_token)
            || Carbon::parse($record->expires_at)->isPast()
            || ! hash_equals($record->reset_token, hash('sha256', $plainToken))
        ) {
            DB::table('password_reset_otps')->where('email', $email)->delete();
            $request->session()->forget('password_reset_otp');

            return redirect()
                ->route('password.request')
                ->withErrors(['email' => 'Sesi verifikasi tidak valid atau kedaluwarsa. Silakan minta kode OTP baru.']);
        }

        $user = User::where('email', $email)->first();

        if (! $user) {
            $request->session()->forget('password_reset_otp');

            return redirect()
                ->route('password.request')
                ->withErrors(['email' => 'Akun tidak ditemukan.']);
        }

        $user->forceFill([
            'password' => Hash::make($request->string('password')->toString()),
            'remember_token' => Str::random(60),
        ])->save();

        event(new PasswordReset($user));

        DB::table('password_reset_otps')->where('email', $email)->delete();
        $request->session()->forget('password_reset_otp');

        return redirect()
            ->route('login')
            ->with('status', 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.');
    }

    /**
     * Clear the current OTP session so the user can enter a different email.
     */
    public function changeEmail(Request $request): RedirectResponse
    {
        $request->session()->forget('password_reset_otp');

        return redirect()->route('password.request');
    }
}

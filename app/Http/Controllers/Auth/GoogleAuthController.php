<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    public function redirect(Request $request, string $mode): RedirectResponse
    {
        abort_unless(in_array($mode, ['login', 'register'], true), 404);

        $clientId = (string) config('services.google.client_id');
        $clientSecret = (string) config('services.google.client_secret');

        if ($clientId === '' || $clientSecret === '') {
            $targetRoute = $mode === 'register' ? 'register' : 'login';

            return redirect()
                ->route($targetRoute)
                ->withErrors([
                    'email' => 'Login Google belum dikonfigurasi. Tambahkan GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di file .env.',
                ]);
        }

        $state = Str::random(40);
        $request->session()->put('google_oauth_state', $state);
        $request->session()->put('google_oauth_mode', $mode);

        $query = http_build_query([
            'client_id' => $clientId,
            'redirect_uri' => $this->redirectUri(),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'prompt' => 'select_account',
        ]);

        return redirect()->away('https://accounts.google.com/o/oauth2/v2/auth?'.$query);
    }

    public function callback(Request $request): RedirectResponse
    {
        $expectedState = (string) $request->session()->pull('google_oauth_state', '');
        $mode = (string) $request->session()->pull('google_oauth_mode', 'login');
        $fallbackRoute = $mode === 'register' ? 'register' : 'login';

        if (
            $request->filled('error') ||
            ! $request->filled('code') ||
            $expectedState === '' ||
            ! hash_equals($expectedState, (string) $request->query('state', ''))
        ) {
            return redirect()
                ->route($fallbackRoute)
                ->withErrors(['email' => 'Autentikasi Google dibatalkan atau tidak valid. Silakan coba lagi.']);
        }

        $tokenResponse = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'client_id' => config('services.google.client_id'),
            'client_secret' => config('services.google.client_secret'),
            'redirect_uri' => $this->redirectUri(),
            'grant_type' => 'authorization_code',
            'code' => $request->query('code'),
        ]);

        if (! $tokenResponse->successful() || ! $tokenResponse->json('access_token')) {
            return redirect()
                ->route($fallbackRoute)
                ->withErrors(['email' => 'Gagal memverifikasi akun Google. Silakan coba lagi.']);
        }

        $profileResponse = Http::withToken((string) $tokenResponse->json('access_token'))
            ->get('https://www.googleapis.com/oauth2/v3/userinfo');

        $googleId = (string) $profileResponse->json('sub', '');
        $email = strtolower(trim((string) $profileResponse->json('email', '')));
        $name = trim((string) $profileResponse->json('name', '')) ?: explode('@', $email)[0];

        if (! $profileResponse->successful() || $googleId === '' || $email === '') {
            return redirect()
                ->route($fallbackRoute)
                ->withErrors(['email' => 'Gagal mengambil data profil dari akun Google.']);
        }

        $existingUser = User::where('google_id', $googleId)
            ->orWhere('email', $email)
            ->first();

        if ($mode === 'login') {
            if (! $existingUser) {
                return redirect()
                    ->route('login')
                    ->withErrors([
                        'email' => 'Akun Google ini belum terdaftar. Silakan daftar terlebih dahulu menggunakan menu Daftar.',
                    ]);
            }

            if (! $existingUser->google_id) {
                $existingUser->update(['google_id' => $googleId]);
            }

            Auth::login($existingUser, true);
            $request->session()->regenerate();

            return redirect()->intended(route('dashboard', absolute: false));
        }

        // Register mode
        if ($existingUser) {
            return redirect()
                ->route('login')
                ->withErrors([
                    'email' => 'Email Google ini sudah terdaftar. Silakan masuk melalui halaman Login.',
                ]);
        }

        $user = User::create([
            'name' => $name,
            'email' => $email,
            'google_id' => $googleId,
            'password' => Hash::make(Str::random(32)),
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();

        return redirect()
            ->route('login')
            ->with('status', 'Akun Google berhasil didaftarkan. Silakan masuk menggunakan tombol Masuk dengan Google.');
    }

    private function redirectUri(): string
    {
        return (string) (config('services.google.redirect') ?: route('auth.google.callback'));
    }
}

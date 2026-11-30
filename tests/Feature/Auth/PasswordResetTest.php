<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\PasswordResetOtpNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_reset_password_screen_can_be_rendered(): void
    {
        $response = $this->get('/forgot-password');

        $response->assertStatus(200);
    }

    public function test_otp_can_be_requested_for_registered_email(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $response = $this->post('/forgot-password', ['email' => $user->email]);

        $response
            ->assertRedirect(route('password.request'))
            ->assertSessionHas('password_reset_otp.email', $user->email);

        Notification::assertSentTo($user, PasswordResetOtpNotification::class, function ($notification) {
            return preg_match('/^\d{6}$/', $notification->code) === 1;
        });
    }

    public function test_otp_cannot_be_requested_for_unregistered_email(): void
    {
        Notification::fake();

        $response = $this->post('/forgot-password', ['email' => 'tidakada@example.com']);

        $response->assertSessionHasErrors('email');
        Notification::assertNothingSent();
    }

    public function test_resend_otp_enforces_cooldown(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email])
            ->assertRedirect(route('password.request'));

        $this->post('/forgot-password', ['email' => $user->email])
            ->assertSessionHasErrors('email');
    }

    public function test_invalid_otp_is_rejected_and_locks_after_five_attempts(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        $sentCode = null;
        Notification::assertSentTo($user, PasswordResetOtpNotification::class, function ($notification) use (&$sentCode) {
            $sentCode = $notification->code;

            return true;
        });

        $wrongCode = $sentCode === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 4; $i++) {
            $this->post('/forgot-password/verify-otp', ['code' => $wrongCode])
                ->assertSessionHasErrors('code');
        }

        // 5th failed attempt invalidates the OTP and returns to email step
        $this->post('/forgot-password/verify-otp', ['code' => $wrongCode])
            ->assertRedirect(route('password.request'))
            ->assertSessionHasErrors('email');

        $this->assertDatabaseMissing('password_reset_otps', ['email' => $user->email]);
    }

    public function test_expired_otp_is_rejected(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        $sentCode = null;
        Notification::assertSentTo($user, PasswordResetOtpNotification::class, function ($notification) use (&$sentCode) {
            $sentCode = $notification->code;

            return true;
        });

        DB::table('password_reset_otps')
            ->where('email', $user->email)
            ->update(['expires_at' => now()->subMinute()]);

        $this->post('/forgot-password/verify-otp', ['code' => $sentCode])
            ->assertRedirect(route('password.request'))
            ->assertSessionHasErrors('email');
    }

    public function test_password_can_be_reset_with_valid_otp(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        $sentCode = null;
        Notification::assertSentTo($user, PasswordResetOtpNotification::class, function ($notification) use (&$sentCode) {
            $sentCode = $notification->code;

            return true;
        });

        $this->post('/forgot-password/verify-otp', ['code' => $sentCode])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('password.request'));

        // Weak password should fail validation
        $this->post('/forgot-password/reset', [
            'password' => 'lemah123',
            'password_confirmation' => 'lemah123',
        ])->assertSessionHasErrors('password');

        // Strong password succeeds
        $this->post('/forgot-password/reset', [
            'password' => 'ResetPass!1',
            'password_confirmation' => 'ResetPass!1',
        ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('login'));

        $this->assertTrue(Hash::check('ResetPass!1', $user->fresh()->password));
        $this->assertDatabaseMissing('password_reset_otps', ['email' => $user->email]);
    }
}

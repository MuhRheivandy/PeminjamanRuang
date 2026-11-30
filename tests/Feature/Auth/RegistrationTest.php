<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register(): void
    {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'Password!1',
            'password_confirmation' => 'Password!1',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('buildings.index', absolute: false));
    }

    public function test_registration_rejects_weak_password_without_number_or_symbol(): void
    {
        $this->post('/register', [
            'name' => 'Weak User',
            'email' => 'weak@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertSessionHasErrors('password');

        $this->assertGuest();
    }
}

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

    public function test_new_users_can_register_with_google_email(): void
    {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'testuser@gmail.com',
            'password' => 'Password!1',
            'password_confirmation' => 'Password!1',
        ]);

        $this->assertGuest();
        $response
            ->assertRedirect(route('login'))
            ->assertSessionHas('status');
        $this->assertDatabaseHas('users', ['email' => 'testuser@gmail.com']);
    }

    public function test_registration_rejects_non_google_email(): void
    {
        $this->post('/register', [
            'name' => 'Non Gmail User',
            'email' => 'test@example.com',
            'password' => 'Password!1',
            'password_confirmation' => 'Password!1',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => 'test@example.com']);
    }

    public function test_registration_rejects_weak_password_without_number_or_symbol(): void
    {
        $this->post('/register', [
            'name' => 'Weak User',
            'email' => 'weakuser@gmail.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertSessionHasErrors('password');

        $this->assertGuest();
    }
}

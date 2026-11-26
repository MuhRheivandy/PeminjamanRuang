<?php

use App\Models\Booking;
use App\Models\BookingEvent;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('bookings:expire', function () {
    Booking::where('status', 'pending')->where('starts_at', '<=', now())->chunkById(100, function ($items) {
        foreach ($items as $booking) {
            $booking->update(['status' => 'expired']);
            BookingEvent::create(['booking_id' => $booking->id, 'action' => 'expired', 'from_status' => 'pending', 'to_status' => 'expired']);
        }
    });
})->purpose('Expire pending bookings whose start time has arrived');

Schedule::command('bookings:expire')->everyMinute()->withoutOverlapping();

<?php

use App\Http\Controllers\AdminBookingController;
use App\Http\Controllers\AdminMasterController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    if (! auth()->check()) {
        return redirect()->route('login');
    }

    return redirect()->route(auth()->user()->isAdmin() ? 'admin.dashboard' : 'buildings.index');
})->name('home');
Route::middleware('auth')->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('/petunjuk', fn () => Inertia::render('Guide'))->name('guide');
    Route::get('/gedung', [CatalogController::class, 'buildings'])->name('buildings.index');
    Route::get('/gedung/{building}', [CatalogController::class, 'building'])->name('buildings.show');
    Route::get('/ruangan/{room}', [CatalogController::class, 'room'])->name('rooms.show');
    Route::get('/ruangan/{room}/availability', [CatalogController::class, 'availability'])->name('rooms.availability');
    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [AdminBookingController::class, 'dashboard'])->name('dashboard');
        Route::get('/pengajuan', [AdminBookingController::class, 'index'])->name('bookings.index');
        Route::get('/jadwal', [AdminBookingController::class, 'schedule'])->name('schedule');
        Route::get('/pengajuan/{booking}', [AdminBookingController::class, 'show'])->name('bookings.show');
        Route::post('/pengajuan/{booking}/approve', [AdminBookingController::class, 'approve'])->name('bookings.approve');
        Route::post('/pengajuan/{booking}/reject', [AdminBookingController::class, 'reject'])->name('bookings.reject');
        Route::post('/pengajuan/{booking}/cancel', [AdminBookingController::class, 'cancel'])->name('bookings.cancel');
        Route::get('/gedung', [AdminMasterController::class, 'buildings'])->name('buildings.index');
        Route::post('/gedung', [AdminMasterController::class, 'storeBuilding'])->name('buildings.store');
        Route::patch('/gedung/{building}', [AdminMasterController::class, 'updateBuilding'])->name('buildings.update');
        Route::post('/gedung/{building}/archive', [AdminMasterController::class, 'archiveBuilding'])->name('buildings.archive');
        Route::post('/gedung/{building}/maintenance', [AdminMasterController::class, 'toggleBuildingMaintenance'])->name('buildings.maintenance');
        Route::get('/ruangan', [AdminMasterController::class, 'rooms'])->name('rooms.index');
        Route::post('/ruangan', [AdminMasterController::class, 'storeRoom'])->name('rooms.store');
        Route::patch('/ruangan/{room}', [AdminMasterController::class, 'updateRoom'])->name('rooms.update');
        Route::post('/ruangan/{room}/archive', [AdminMasterController::class, 'archiveRoom'])->name('rooms.archive');
        Route::post('/ruangan/{room}/maintenance', [AdminMasterController::class, 'toggleRoomMaintenance'])->name('rooms.maintenance');
    });
    Route::get('/pengajuan/create', [BookingController::class, 'create'])->name('bookings.create');
    Route::post('/pengajuan', [BookingController::class, 'store'])->name('bookings.store');
    Route::get('/pengajuan', [BookingController::class, 'index'])->name('bookings.index');
    Route::get('/pengajuan/{booking}', [BookingController::class, 'show'])->name('bookings.show');
    Route::get('/pengajuan/{booking}/edit', [BookingController::class, 'edit'])->name('bookings.edit');
    Route::patch('/pengajuan/{booking}', [BookingController::class, 'update'])->name('bookings.update');
    Route::post('/pengajuan/{booking}/cancel', [BookingController::class, 'cancel'])->name('bookings.cancel');
    Route::get('/pengajuan/{booking}/signature', [BookingController::class, 'signature'])->name('bookings.signature');
    Route::get('/pengajuan/{booking}/ktm', [BookingController::class, 'ktm'])->name('bookings.ktm');
    Route::get('/pengajuan/{booking}/surat', [BookingController::class, 'letter'])->name('bookings.letter');
});
require __DIR__.'/auth.php';

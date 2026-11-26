<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('oauth_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('provider');
            $table->string('provider_user_id');
            $table->timestampsTz();
            $table->unique(['provider', 'provider_user_id']);
            $table->unique(['user_id', 'provider']);
        });
        Schema::create('buildings', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('image_path')->nullable();
            $table->timestampTz('archived_at')->nullable();
            $table->timestampsTz();
        });
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('building_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('room_type');
            $table->unsignedInteger('capacity');
            $table->string('location_label')->nullable();
            $table->text('description');
            $table->json('facilities');
            $table->string('furniture_layout');
            $table->string('image_path')->nullable();
            $table->timestampTz('archived_at')->nullable();
            $table->timestampsTz();
            $table->unique(['building_id', 'name']);
            $table->index(['building_id', 'archived_at']);
        });
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('reference')->unique();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('room_id')->constrained()->restrictOnDelete();
            $table->string('status')->default('pending');
            $table->timestampTz('starts_at');
            $table->timestampTz('ends_at');
            $table->string('applicant_name');
            $table->string('identity_number');
            $table->string('phone');
            $table->string('organizer_name');
            $table->string('event_name', 150);
            $table->text('event_description');
            $table->unsignedInteger('participant_count');
            $table->string('logo_path')->nullable();
            $table->string('signature_path');
            $table->string('terms_version')->default('2026-11');
            $table->timestampTz('consent_at');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('reviewed_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('cancelled_at')->nullable();
            $table->uuid('request_key');
            $table->unsignedInteger('revision')->default(1);
            $table->timestampsTz();
            $table->unique(['user_id', 'request_key']);
            $table->index(['room_id', 'starts_at', 'ends_at']);
            $table->index(['user_id', 'created_at']);
            $table->index(['status', 'starts_at']);
        });
        Schema::create('booking_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained()->restrictOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('action');
            $table->string('from_status')->nullable();
            $table->string('to_status');
            $table->text('reason')->nullable();
            $table->json('metadata')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['booking_id', 'created_at']);
        });
        Schema::create('letter_sequences', function (Blueprint $table) {
            $table->unsignedInteger('year')->primary();
            $table->unsignedInteger('last_number')->default(0);
        });
        Schema::create('approval_letters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->unique()->constrained()->restrictOnDelete();
            $table->string('letter_number')->unique();
            $table->foreignId('issued_by')->constrained('users')->restrictOnDelete();
            $table->timestampTz('issued_at');
            $table->json('snapshot');
            $table->string('generation_status')->default('queued');
            $table->string('pdf_path')->nullable();
            $table->string('pdf_sha256')->nullable();
            $table->timestampTz('invalidated_at')->nullable();
            $table->timestampsTz();
        });
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('entity_type');
            $table->unsignedBigInteger('entity_id');
            $table->string('action');
            $table->json('metadata')->nullable();
            $table->timestampTz('created_at')->useCurrent();
        });
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('CREATE EXTENSION IF NOT EXISTS btree_gist');
            DB::statement('ALTER TABLE bookings ADD CONSTRAINT booking_time_valid CHECK (ends_at > starts_at)');
            DB::statement("ALTER TABLE bookings ADD CONSTRAINT booking_status_valid CHECK (status IN ('pending','approved','rejected','cancelled','expired'))");
            DB::statement("ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (status IN ('pending','approved'))");
        }
    }

    public function down(): void
    {
        foreach (['audit_logs', 'approval_letters', 'letter_sequences', 'booking_events', 'bookings', 'rooms', 'buildings', 'oauth_accounts'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};

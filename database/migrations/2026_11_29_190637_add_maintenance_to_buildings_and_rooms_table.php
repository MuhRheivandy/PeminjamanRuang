<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('buildings', function (Blueprint $table) {
            $table->boolean('is_maintenance')->default(false)->after('archived_at');
            $table->string('maintenance_reason', 500)->nullable()->after('is_maintenance');
        });

        Schema::table('rooms', function (Blueprint $table) {
            $table->boolean('is_maintenance')->default(false)->after('archived_at');
            $table->string('maintenance_reason', 500)->nullable()->after('is_maintenance');
        });
    }

    public function down(): void
    {
        Schema::table('buildings', function (Blueprint $table) {
            $table->dropColumn(['is_maintenance', 'maintenance_reason']);
        });

        Schema::table('rooms', function (Blueprint $table) {
            $table->dropColumn(['is_maintenance', 'maintenance_reason']);
        });
    }
};

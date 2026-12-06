<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('kos', function (Blueprint $table) {
            $table->timestamp('takedown_at')->nullable();
            $table->text('takedown_reason')->nullable();
        });
    }

    public function down(): void
    {
        if (DB::table('kos')->whereNotNull('takedown_at')->exists()) {
            throw new RuntimeException('Cabut pembatasan iklan sebelum mengembalikan migrasi ini.');
        }
        Schema::table('kos', fn (Blueprint $table) => $table->dropColumn(['takedown_at', 'takedown_reason']));
    }
};

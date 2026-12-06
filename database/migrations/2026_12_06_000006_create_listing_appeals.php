<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('banding_kos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kos_id')->constrained('kos');
            $table->foreignId('pemohon_id')->constrained('pengguna');
            $table->unsignedBigInteger('versi_penurunan');
            $table->text('alasan_penurunan');
            $table->text('alasan_banding');
            $table->string('bukti_privat')->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->foreignId('peninjau_id')->nullable()->constrained('pengguna');
            $table->text('catatan_admin')->nullable();
            $table->timestamp('diajukan_at');
            $table->timestamp('diputuskan_at')->nullable();
            $table->index(['kos_id', 'versi_penurunan', 'status']);
            $table->index(['pemohon_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('banding_kos');
    }
};

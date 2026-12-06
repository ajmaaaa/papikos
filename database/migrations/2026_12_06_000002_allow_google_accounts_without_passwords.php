<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\{DB, Hash, Schema};
use Illuminate\Support\Str;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('pengguna', fn (Blueprint $table) => $table->text('password_hash')->nullable()->change());
    }

    public function down(): void
    {
        // Older releases require a hash even for accounts that sign in only with Google.
        $accounts = DB::table('pengguna')->whereNull('password_hash');
        if ($accounts->exists()) $accounts->update(['password_hash' => Hash::make(Str::random(64))]);
        Schema::table('pengguna', fn (Blueprint $table) => $table->text('password_hash')->change());
    }
};

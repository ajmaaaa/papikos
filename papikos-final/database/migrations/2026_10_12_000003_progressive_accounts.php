<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\{DB,Schema};
return new class extends Migration {
    public function up():void {
        Schema::table('pengguna',function(Blueprint $t){$t->string('hp',191)->nullable()->change();$t->timestamp('hp_verified_at')->nullable();});
        DB::table('pengguna')->where('status','aktif')->whereNotNull('hp')->update(['hp_verified_at'=>now()]);
        Schema::create('kos_tersimpan',function(Blueprint $t){$t->foreignId('pengguna_id')->constrained('pengguna')->cascadeOnDelete();$t->foreignId('kos_id')->constrained('kos')->cascadeOnDelete();$t->timestamp('created_at')->useCurrent();$t->primary(['pengguna_id','kos_id']);});
    }
    public function down():void {Schema::dropIfExists('kos_tersimpan');Schema::table('pengguna',fn(Blueprint $t)=>$t->dropColumn('hp_verified_at'));}
};

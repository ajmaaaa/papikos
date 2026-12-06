<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up():void{Schema::table('kasus_refund',fn(Blueprint $t)=>$t->text('bukti_privat')->nullable());}
    public function down():void{Schema::table('kasus_refund',fn(Blueprint $t)=>$t->dropColumn('bukti_privat'));}
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        // Fresh installs already load this column from relational-model.json.
        if (!Schema::hasColumn('pengajuan_keluar','pengecualian_diminta')) {
            Schema::table('pengajuan_keluar',fn(Blueprint $t)=>$t->unsignedBigInteger('pengecualian_diminta')->default(0));
        }
    }

    public function down():void
    {
        Schema::table('pengajuan_keluar',fn(Blueprint $t)=>$t->dropColumn('pengecualian_diminta'));
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\{DB,Schema};

return new class extends Migration {
    public $withinTransaction=false;

    private function changeLeaseStatus(array $statuses):void
    {
        if(DB::getDriverName()!=='sqlite'){
            Schema::table('sewa',fn(Blueprint $t)=>$t->enum('status',$statuses)->change());
            return;
        }
        // Rebuilding SQLite's enum CHECK must preserve incoming FKs, indexes and the availability view.
        if(DB::transactionLevel()>0)throw new RuntimeException('Migrasi status sewa harus dijalankan di luar transaksi SQLite.');
        $view=DB::table('sqlite_master')->where('type','view')->where('name','ketersediaan')->value('sql');
        $foreignKeys=(bool)DB::scalar('PRAGMA foreign_keys');Schema::disableForeignKeyConstraints();
        try{
            DB::transaction(function()use($statuses,$view){
                DB::statement('DROP VIEW IF EXISTS ketersediaan');
                Schema::table('sewa',fn(Blueprint $t)=>$t->enum('status',$statuses)->change());
                if($view)DB::statement($view);
                if(DB::select('PRAGMA foreign_key_check'))throw new RuntimeException('Relasi sewa tidak valid setelah migrasi.');
            });
        }finally{if($foreignKeys)Schema::enableForeignKeyConstraints();}
    }
    public function up():void
    {
        foreach(['kebijakan_pembatalan_snapshot','hasil_pembatalan_snapshot']as$column){
            if(!Schema::hasColumn('pemesanan',$column))Schema::table('pemesanan',fn(Blueprint $t)=>$t->text($column)->nullable());
        }
        $this->changeLeaseStatus(['terjadwal','aktif','selesai','dibatalkan']);
    }
    public function down():void
    {
        if(DB::table('sewa')->where('status','dibatalkan')->exists())throw new RuntimeException('Rollback ditolak: masih ada sewa dibatalkan.');
        $this->changeLeaseStatus(['terjadwal','aktif','selesai']);
        foreach(['kebijakan_pembatalan_snapshot','hasil_pembatalan_snapshot']as$column){
            if(Schema::hasColumn('pemesanan',$column))Schema::table('pemesanan',fn(Blueprint $t)=>$t->dropColumn($column));
        }
    }
};

<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
return new class extends Migration {
    public function up():void{
        if(DB::getDriverName()==='mysql'){
            DB::unprepared("CREATE TRIGGER audit_log_no_update BEFORE UPDATE ON audit_log FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='audit_log hanya dapat ditambahkan'");
            DB::unprepared("CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='audit_log hanya dapat ditambahkan'");
        }else{
            DB::unprepared("CREATE TRIGGER audit_log_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT,'audit_log hanya dapat ditambahkan'); END");
            DB::unprepared("CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT,'audit_log hanya dapat ditambahkan'); END");
        }
    }
    public function down():void{DB::statement('DROP TRIGGER IF EXISTS audit_log_no_update');DB::statement('DROP TRIGGER IF EXISTS audit_log_no_delete');}
};

<?php
namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\{Crypt,Storage};
use Symfony\Component\Process\Process;

class DatabaseRestore extends Command
{
    protected $signature='papikos:restore {backup : Nama berkas di direktori backups} {--confirm : Konfirmasi penggantian data database tujuan}';
    protected $description='Pulihkan backup terenkripsi setelah konfirmasi eksplisit';
    public function handle():int
    {
        if(!$this->option('confirm')){$this->error('Pemulihan menggantikan data tujuan. Gunakan --confirm hanya setelah menyiapkan backup dan memilih database tujuan.');return self::FAILURE;}
        $name=(string)$this->argument('backup');if(basename($name)!==$name||!str_ends_with($name,'.sql.gz.enc')||config('database.default')!=='mysql'){$this->error('Nama backup atau koneksi tidak sah.');return self::FAILURE;}
        $path='backups/'.$name;if(!Storage::disk('local')->exists($path)){$this->error('Backup tidak ditemukan.');return self::FAILURE;}
        $sql=gzdecode(base64_decode(Crypt::decryptString(Storage::disk('local')->get($path)),true));if($sql===false){$this->error('Isi backup tidak sah.');return self::FAILURE;}
        $config=config('database.connections.mysql');$temp=tempnam(sys_get_temp_dir(),'papikos-restore-');chmod($temp,0600);
        $escape=fn($s)=>'"'.str_replace(['\\','"',"\n","\r"],['\\\\','\\"','\\n','\\r'],(string)$s).'"';
        file_put_contents($temp,"[client]\nuser=".$escape($config['username'])."\npassword=".$escape($config['password'])."\nhost=".$escape($config['host'])."\nport=".(int)$config['port']."\n");
        try{$p=new Process([env('MYSQL_BINARY',is_executable('/opt/lampp/bin/mysql')?'/opt/lampp/bin/mysql':'mariadb'),'--defaults-file='.$temp,'--protocol=TCP',$config['database']]);$p->setInput($sql);$p->setTimeout(120);$p->mustRun();$this->info('Pemulihan database selesai.');return self::SUCCESS;}
        catch(\Throwable$e){$this->error('Pemulihan gagal. Periksa log server dan database tujuan.');report($e);return self::FAILURE;}
        finally{if(is_file($temp))unlink($temp);}
    }
}

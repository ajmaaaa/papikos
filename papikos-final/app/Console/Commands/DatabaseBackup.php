<?php
namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\{Crypt,Storage};
use Symfony\Component\Process\Process;

class DatabaseBackup extends Command
{
    protected $signature='papikos:backup';
    protected $description='Simpan backup MySQL konsisten dan terenkripsi pada penyimpanan privat';
    public function handle():int
    {
        if(config('database.default')!=='mysql'){$this->error('Backup ini menggunakan koneksi MySQL.');return self::FAILURE;}
        $config=config('database.connections.mysql');$binary=env('MYSQLDUMP_BINARY',is_executable('/opt/lampp/bin/mysqldump')?'/opt/lampp/bin/mysqldump':'mariadb-dump');
        $temp=tempnam(sys_get_temp_dir(),'papikos-db-');chmod($temp,0600);
        $escape=fn($s)=>'"'.str_replace(['\\','"',"\n","\r"],['\\\\','\\"','\\n','\\r'],(string)$s).'"';
        file_put_contents($temp,"[client]\nuser=".$escape($config['username'])."\npassword=".$escape($config['password'])."\nhost=".$escape($config['host'])."\nport=".(int)$config['port']."\n");
        $args=[$binary,'--defaults-file='.$temp,'--protocol=TCP','--single-transaction','--skip-lock-tables','--hex-blob','--default-character-set=utf8mb4',$config['database']];
        try{
            $process=new Process($args);$process->setTimeout(120);$process->mustRun();
            $name='backups/papikos_'.now()->format('Ymd_His').'.sql.gz.enc';
            Storage::disk('local')->put($name,Crypt::encryptString(base64_encode(gzencode($process->getOutput(),9))));
            $this->info('Backup terenkripsi tersimpan pada penyimpanan privat: '.$name);
            foreach(Storage::disk('local')->files('backups')as$file)if(Storage::disk('local')->lastModified($file)<now()->subDays(14)->timestamp)Storage::disk('local')->delete($file);
            return self::SUCCESS;
        }catch(\Throwable$e){$this->error('Backup belum berhasil. Periksa konfigurasi koneksi dan utilitas dump MySQL.');report($e);return self::FAILURE;}
        finally{if(is_file($temp))unlink($temp);}
    }
}

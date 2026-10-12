<?php
namespace App\Console\Commands;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\{DB,Hash,Validator};
class CreateAdmin extends Command
{
    protected $signature='papikos:admin {email} {name} {phone}';
    protected $description='Buat akun administrator pertama dengan sandi yang dimasukkan secara privat';
    public function handle():int
    {
        if(DB::table('pengguna')->where('peran','admin')->exists()){$this->error('Administrator sudah tersedia. Kelola akses dari akun yang berwenang.');return self::FAILURE;}
        $data=['email'=>mb_strtolower($this->argument('email')),'nama'=>$this->argument('name'),'hp'=>$this->argument('phone'),'password'=>$this->secret('Sandi (minimal 8 karakter)'),'password_confirmation'=>$this->secret('Ulangi sandi')];
        $v=Validator::make($data,['email'=>'required|email|max:191|unique:pengguna,email','nama'=>'required|string|max:100','hp'=>['required','regex:/^08[0-9]{8,12}$/','unique:pengguna,hp'],'password'=>'required|string|min:8|confirmed']);
        if($v->fails()){$this->error($v->errors()->first());return self::FAILURE;}
        DB::transaction(function()use($data){$id=DB::table('pengguna')->insertGetId(['email'=>$data['email'],'nama'=>$data['nama'],'hp'=>$data['hp'],'password_hash'=>Hash::make($data['password']),'peran'=>'admin','status'=>'aktif','created_at'=>now()]);app(\App\Services\BusinessEvents::class)->record($id,'buat_admin_awal','pengguna:'.$id);});
        $this->info('Administrator pertama berhasil dibuat.');return self::SUCCESS;
    }
}

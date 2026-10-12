<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class IdentityGateway
{
    public function verify(string $nik, string $name): array
    {
        $driver = config('papikos.identity.driver');
        if ($driver === 'testing') {
            if(app()->environment('production'))return ['status'=>'gagal_layanan','mode'=>'produksi','provider'=>'layanan_identitas','reference'=>null];
            $expected = config('papikos.identity.fixtures')[$nik] ?? null;
            return ['status' => $expected && mb_strtolower(trim($expected)) === mb_strtolower(trim($name)) ? 'sesuai' : 'tidak_sesuai', 'mode' => 'uji', 'provider' => 'data_uji', 'reference' => 'TEST'.substr(hash('sha256', $nik), 0, 12)];
        }
        if(!config('papikos.identity.url')||!config('papikos.identity.key'))return ['status'=>'gagal_layanan','mode'=>'produksi','provider'=>'layanan_identitas','reference'=>null];
        try {
            $r = Http::withToken(config('papikos.identity.key'))->acceptJson()->connectTimeout(5)->timeout(15)
                ->post(config('papikos.identity.url'), ['nik' => $nik, 'nama' => $name])->throw()->json();
            return ['status' => ($r['match'] ?? false) === true ? 'sesuai' : 'tidak_sesuai', 'mode' => 'produksi', 'provider' => 'layanan_identitas', 'reference' => $r['reference'] ?? null];
        } catch (\Throwable $e) {
            // Do not write NIK or the request body to application logs.
            return ['status' => 'gagal_layanan', 'mode' => 'produksi', 'provider' => 'layanan_identitas', 'reference' => null];
        }
    }
}

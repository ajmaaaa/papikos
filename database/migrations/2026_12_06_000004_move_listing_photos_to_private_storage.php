<?php

use App\Services\ListingPhoto;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\{DB, Storage};

return new class extends Migration {
    public function up(): void
    {
        $legacy = Storage::build(['driver' => 'local', 'root' => storage_path('app/public'), 'throw' => true]);
        $private = Storage::disk('local');
        $rows = DB::table('foto_kos')->join('kos', 'kos.id', '=', 'foto_kos.kos_id')
            ->select('foto_kos.id', 'foto_kos.url', 'kos.pemilik_id')->where('foto_kos.url', 'like', '/storage/kos/%');
        foreach ($rows->lazyById(200, 'foto_kos.id', 'id') as $photo) {
            $url = ListingPhoto::url(substr($photo->url, strlen('/storage/')));
            $key = ListingPhoto::ownedKey($url, (int) $photo->pemilik_id);
            if (!$key) continue;
            if (!$private->exists($key) && $legacy->exists($key)) {
                $stream = $legacy->readStream($key);
                try {
                    if (!$private->put($key, $stream)) throw new RuntimeException('Foto lama belum dapat dipindahkan.');
                } finally {
                    fclose($stream);
                }
            }
            DB::table('foto_kos')->where('id', $photo->id)->update(['url' => $url]);
        }
    }

    public function down(): void
    {
        // Do not restore public access to private media when rolling back migrations.
    }
};

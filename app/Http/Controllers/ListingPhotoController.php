<?php

namespace App\Http\Controllers;

use App\Http\Middleware\ActiveAccount;
use App\Services\{BookingService, ListingPhoto};
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{DB, Storage};
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class ListingPhotoController extends Controller
{
    public function store(Request $request, BookingService $bookings)
    {
        $owner = $request->user();
        $bookings->role($owner, 'pemilik');
        $data = $request->validate([
            'photos' => 'required|list|min:1|max:10',
            'photos.*' => 'required|image|mimes:jpg,jpeg,png|max:2048|dimensions:max_width=4096,max_height=4096',
        ]);

        $disk = Storage::disk('local');
        $saved = [];
        try {
            foreach ($data['photos'] as $file) {
                $png = $file->getMimeType() === 'image/png';
                $key = 'kos/'.$owner->id.'/'.Str::uuid().($png ? '.png' : '.jpg');
                $stream = tmpfile();
                abort_unless($stream, 500, 'Foto kos belum dapat disimpan.');
                try {
                    $image = $this->decode($file);
                    if ($png) imagesavealpha($image, true);
                    $encoded = $png ? imagepng($image, $stream) : imagejpeg($image, $stream, 90);
                    unset($image);
                    $saved[] = $key;
                    abort_unless($encoded && rewind($stream) && $disk->put($key, $stream), 500, 'Foto kos belum dapat disimpan.');
                } finally {
                    fclose($stream);
                }
            }
        } catch (\Throwable $error) {
            $disk->delete($saved);
            throw $error;
        }
        return response()->json(['urls' => array_map(ListingPhoto::url(...), $saved)]);
    }

    public function show(Request $request, int $owner, string $filename)
    {
        $key = "kos/$owner/$filename";
        $listings = DB::table('foto_kos')->join('kos', 'kos.id', '=', 'foto_kos.kos_id')
            ->where('foto_kos.url', ListingPhoto::url($key))->where('kos.pemilik_id', $owner);
        if (!(clone $listings)->where('kos.verifikasi', 'terverifikasi')->where('kos.terlihat', true)->whereNull('kos.archived_at')->exists()) {
            abort_unless(ActiveAccount::valid($request), 404);
            $viewer = $request->user();
            abort_unless(($viewer->peran === 'pemilik' && $viewer->id === $owner) ||
                ($viewer->peran === 'admin' && $listings->exists()), 404);
        }

        $disk = Storage::disk('local');
        abort_unless($disk->exists($key), 404);
        $mime = str_ends_with($filename, '.png') ? 'image/png' : 'image/jpeg';
        return $disk->response($key, $filename, ['Content-Type' => $mime, 'Cache-Control' => 'private, no-store']);
    }

    private function decode(UploadedFile $file): \GdImage
    {
        try {
            $image = imagecreatefromstring($file->get());
        } catch (\ErrorException) {
            $image = false;
        }
        if (!$image) throw ValidationException::withMessages(['photos' => 'Gunakan berkas JPG atau PNG yang bisa dibuka.']);
        return $image;
    }
}

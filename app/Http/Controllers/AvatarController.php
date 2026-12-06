<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{DB, Storage};
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class AvatarController extends Controller
{
    public function show(Request $request)
    {
        $path = $request->user()->avatar_path;
        $disk = Storage::disk('local');
        abort_unless($path && $disk->exists($path), 404);
        return $disk->response($path, 'foto-profil.jpg', ['Content-Type' => 'image/jpeg', 'Cache-Control' => 'private, no-store']);
    }

    public function store(Request $request)
    {
        $request->validate(['avatar' => ['bail', 'required', 'file', 'max:2048', 'mimes:jpg,jpeg,png,webp', 'dimensions:max_width=3072,max_height=3072']]);
        $image = $this->decode($request->file('avatar'));
        $size = min(imagesx($image), imagesy($image));
        $thumbnail = imagecreatetruecolor(256, 256);
        imagefill($thumbnail, 0, 0, imagecolorallocate($thumbnail, 255, 255, 255));
        imagecopyresampled($thumbnail, $image, 0, 0, intdiv(imagesx($image) - $size, 2), intdiv(imagesy($image) - $size, 2), 256, 256, $size, $size);
        unset($image);

        $id = $request->user()->id;
        $path = 'avatars/'.$id.'/'.Str::uuid().'.jpg';
        $disk = Storage::disk('local');
        $stream = tmpfile();
        abort_unless($stream, 500, 'Foto profil belum dapat disimpan.');
        try {
            abort_unless(imagejpeg($thumbnail, $stream, 85) && rewind($stream) && $disk->put($path, $stream), 500, 'Foto profil belum dapat disimpan.');
        } finally {
            fclose($stream);
        }

        try {
            $old = $this->replace($id, $path);
        } catch (\Throwable $error) {
            $disk->delete($path);
            throw $error;
        }
        if ($old) $disk->delete($old);
        return response()->json(['message' => 'Foto profil tersimpan.']);
    }

    public function destroy(Request $request)
    {
        $old = $this->replace($request->user()->id, null);
        if ($old) Storage::disk('local')->delete($old);
        return response()->json(['message' => 'Foto profil dihapus.']);
    }

    private function replace(int $id, ?string $path): ?string
    {
        return DB::transaction(function () use ($id, $path) {
            $query = DB::table('pengguna')->where('id', $id);
            $user = $query->lockForUpdate()->firstOrFail();
            $query->update(['avatar_path' => $path]);
            return $user->avatar_path;
        }, 3);
    }

    private function decode(UploadedFile $file): \GdImage
    {
        try {
            $image = imagecreatefromstring($file->get());
        } catch (\ErrorException) {
            $image = false;
        }
        if (!$image) throw ValidationException::withMessages(['avatar' => 'Gunakan foto JPG, PNG, atau WebP yang bisa dibuka.']);
        return $image;
    }
}

<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class BusinessEvents
{
    public function record(?int $actor, string $action, string $object, ?string $reason = null): void
    {
        DB::table('audit_log')->insert(['pelaku_id' => $actor, 'aksi' => $action, 'objek' => $object, 'alasan' => $reason, 'created_at' => now()]);
    }

    public function notify(array $users, string $key, string $title, string $message, string $link = ''): void
    {
        foreach (array_unique($users) as $id) {
            DB::table('outbox')->insertOrIgnore(['event_key' => $key.':'.$id, 'jenis' => 'notifikasi',
                'payload_json' => json_encode(compact('id', 'title', 'message', 'link')), 'created_at' => now(), 'attempts' => 0]);
        }
    }

    public function admins(): array
    {
        return DB::table('pengguna')->where('peran', 'admin')->where('status', 'aktif')->pluck('id')->all();
    }
}

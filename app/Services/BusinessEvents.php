<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class BusinessEvents
{
    public function record(?int $actor, string $action, string $object, ?string $reason = null): void
    {
        DB::table('audit_log')->insert(['pelaku_id' => $actor, 'aksi' => $action, 'objek' => $object, 'alasan' => $reason, 'created_at' => now()]);
    }

    public function notify(array $users, string $key, string $title, string $message, string $link = '', bool $inAppNow = false): void
    {
        foreach (array_unique($users) as $id) {
            $recipientKey = $key.':'.$id;
            if ($inAppNow) $this->publishNotification($id, $recipientKey, $title, $message, $link);
            DB::table('outbox')->insertOrIgnore(['event_key' => $recipientKey, 'jenis' => 'notifikasi',
                'payload_json' => json_encode(compact('id', 'title', 'message', 'link')), 'created_at' => now(), 'attempts' => 0]);
        }
    }

    public function publishNotification(int $id, string $key, string $title, string $message, string $link): void
    {
        DB::table('notifikasi')->insertOrIgnore([
            'penerima_id' => $id, 'event_key' => $key, 'pesan' => json_encode(compact('title', 'message')),
            'tautan_objek' => $link, 'sent_at' => now(),
        ]);
    }

    public function admins(): array
    {
        return DB::table('pengguna')->where('peran', 'admin')->where('status', 'aktif')->pluck('id')->all();
    }
}

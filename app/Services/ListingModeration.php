<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

final class ListingModeration
{
    public function __construct(private BusinessEvents $events) {}

    public function hasPendingAppeal(object $kos): bool
    {
        return DB::table('banding_kos')->where('kos_id', $kos->id)
            ->where('versi_penurunan', $kos->versi)->where('status', 'pending')->exists();
    }

    // Callers hold the kos row lock and verify its current state before applying a decision.
    public function applyLocked(object $kos, int $actor, bool $takingDown, string $reason): int
    {
        $version = (int) $kos->versi + 1;
        DB::table('kos')->where('id', $kos->id)->update([
            'terlihat' => false,
            'takedown_at' => $takingDown ? now() : null,
            'takedown_reason' => $takingDown ? $reason : null,
            'versi' => $version,
        ]);
        $this->events->record($actor, $takingDown ? 'turunkan_kos' : 'cabut_penurunan_kos', 'kos:'.$kos->id, $reason);
        return $version;
    }
}

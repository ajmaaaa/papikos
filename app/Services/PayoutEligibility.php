<?php

namespace App\Services;

final class PayoutEligibility
{
    public static function allows(object $bill, object $attempt, ?object $lease, ?string $cancellation, iterable $refunds): bool
    {
        if ($bill->status !== 'lunas' || !in_array($attempt->status, ['settlement', 'capture'], true) || !$lease) return false;

        $refundId = null;
        if ($lease->status === 'dibatalkan') {
            $result = $cancellation ? json_decode($cancellation, true) : null;
            if ($bill->jenis !== 'awal' || ($result['ledgerAllocated'] ?? false) !== true) return false;
            $refundId = $result['refundCaseId'] ?? null;
            if ($refundId === null && ($result['totalRefund'] ?? null) !== 0) return false;
        } elseif (!in_array($lease->status, ['aktif', 'selesai'], true)) return false;

        $refundCompleted = $refundId === null;
        foreach ($refunds as $refund) {
            if (!in_array($refund->status, ['berhasil', 'ditolak'], true)) return false;
            if ($refundId !== null && (int) $refund->id === (int) $refundId) $refundCompleted = $refund->status === 'berhasil';
        }
        return $refundCompleted;
    }
}

<?php

namespace App\Services;

use App\Models\Pengguna;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentService
{
    public function __construct(private MidtransGateway $gateway, private BookingService $bookings, private BusinessEvents $events) {}

    private function lockChain(int $billId): array
    {
        $bill = DB::table('tagihan')->find($billId); abort_unless($bill, 404);
        $booking = DB::table('pemesanan')->find($bill->pemesanan_id);
        DB::table('tipe_kamar')->where('id', $booking->tipe_kamar_id)->lockForUpdate()->firstOrFail();
        $booking = DB::table('pemesanan')->where('id', $booking->id)->lockForUpdate()->firstOrFail();
        $bill = DB::table('tagihan')->where('id', $billId)->lockForUpdate()->firstOrFail();
        return [$bill, $booking];
    }

    public function checkout(Pengguna $user, int $billId, string $requestKey): array
    {
        $this->bookings->role($user, 'penyewa');
        abort_unless($this->gateway->configured(), 503, 'Pembayaran belum tersedia. Pengelola perlu mengaktifkan layanan pembayaran.');
        $attempt = DB::transaction(function () use ($user, $billId, $requestKey) {
            [$bill, $b] = $this->lockChain($billId);
            abort_unless((int) $b->penyewa_id === $user->id, 403);
            if ($bill->status !== 'belum_lunas') BookingService::reject('Tagihan tidak dapat dibayar.');
            if ($bill->jenis === 'awal') {
                $hold = DB::table('reservasi_kamar')->where('pemesanan_id', $b->id)->first();
                if ($b->status !== 'dikonfirmasi' || !$hold || $hold->status !== 'ditahan' || CarbonImmutable::parse($hold->expires_at)->isPast()) BookingService::reject('Tenggat pembayaran atau reservasi telah berakhir.');
            } else {
                $lease = DB::table('sewa')->find($bill->sewa_id);
                if (!$lease || !in_array($lease->status, ['aktif', 'selesai'])) BookingService::reject('Tagihan tidak berkaitan dengan masa sewa yang sah.');
            }
            $existing = DB::table('percobaan_pembayaran')->where('tagihan_id', $billId)->whereIn('status', ['dibuat', 'pending', 'tidak_pasti'])->lockForUpdate()->first();
            if ($existing) return $existing;
            $key = $user->id.':'.$requestKey;
            $replay = DB::table('percobaan_pembayaran')->where('idempotency_key', $key)->first();
            if ($replay) {
                if ((int) $replay->tagihan_id !== $billId) BookingService::reject('Kunci pembayaran telah dipakai untuk tagihan lain.');
                BookingService::reject('Percobaan ini sudah berakhir. Mulai pembayaran baru.');
            }
            $expiry = $bill->jenis === 'awal' ? $b->tenggat_bayar : now()->addHours(config('papikos.payment_hours'));
            $id = DB::table('percobaan_pembayaran')->insertGetId(['tagihan_id' => $billId, 'order_id' => 'PKPAY'.strtoupper(Str::random(20)),
                'idempotency_key' => $key, 'nominal' => $bill->nominal, 'status' => 'dibuat', 'expires_at' => $expiry, 'needs_reconciliation' => false]);
            return DB::table('percobaan_pembayaran')->find($id);
        }, 3);
        if ($attempt->snap_token) return ['token' => $attempt->snap_token, 'orderId' => $attempt->order_id];
        // Only the creator performs the POST. Other concurrent requests wait/reconcile.
        $creatorKey = $user->id.':'.$requestKey;
        if ($attempt->idempotency_key !== $creatorKey || $attempt->status !== 'dibuat') {
            abort(409, 'Status percobaan sebelumnya belum pasti. Muat ulang status, jangan membuat pembayaran ganda.');
        }
        $claimed = DB::table('percobaan_pembayaran')->where('id', $attempt->id)->where('status', 'dibuat')->whereNull('snap_token')
            ->where('needs_reconciliation', false)->update(['needs_reconciliation' => true]);
        if (!$claimed) abort(409, 'Pembayaran sedang disiapkan. Periksa kembali status beberapa saat lagi.');
        try {
            $response = $this->gateway->checkout($attempt, $user);
            DB::table('percobaan_pembayaran')->where('id', $attempt->id)->whereIn('status', ['dibuat', 'tidak_pasti'])->update(['snap_token' => $response['token'], 'status' => 'pending', 'needs_reconciliation' => false]);
            return ['token' => $response['token'], 'orderId' => $attempt->order_id];
        } catch (\Throwable $e) {
            DB::table('percobaan_pembayaran')->where('id', $attempt->id)->where('status', 'dibuat')->update(['status' => 'tidak_pasti', 'needs_reconciliation' => true]);
            report($e);
            abort(503, 'Layanan pembayaran belum memberi kepastian. Reservasi tetap ditahan sampai rekonsiliasi selesai.');
        }
    }

    public function webhook(array $payload): void
    {
        abort_unless($this->gateway->verify($payload), 403, 'Signature pembayaran tidak sah.');
        $attempt = DB::table('percobaan_pembayaran')->where('order_id', $payload['order_id'])->first();
        abort_unless($attempt, 404, 'Order tidak ditemukan.');
        $this->checkAmount($attempt, $payload);
        $actual = $this->gateway->status($attempt->order_id);
        if (!$actual) {
            DB::table('percobaan_pembayaran')->where('id', $attempt->id)->update(['needs_reconciliation' => true]);
            abort(503, 'Status gateway belum pasti.');
        }
        $this->apply($attempt->id, $actual);
    }

    private function checkAmount(object $attempt, array $data): void
    {
        $amount = (string) ($data['gross_amount'] ?? '');
        abort_unless(($data['order_id'] ?? '') === $attempt->order_id && preg_match('/^\d+(?:\.0{1,2})?$/', $amount)
            && (int) explode('.', $amount)[0] === (int) $attempt->nominal, 422, 'Order atau nominal pembayaran tidak cocok.');
        abort_unless(($data['currency'] ?? 'IDR') === 'IDR', 422, 'Mata uang pembayaran tidak cocok.');
    }

    public function apply(int $attemptId, array $actual): void
    {
        DB::transaction(function () use ($attemptId, $actual) {
            $a = DB::table('percobaan_pembayaran')->find($attemptId); abort_unless($a, 404);
            [$bill, $b] = $this->lockChain($a->tagihan_id);
            $a = DB::table('percobaan_pembayaran')->where('id', $attemptId)->lockForUpdate()->firstOrFail();
            $this->checkAmount($a, $actual);
            $status = $actual['transaction_status'];
            $allowed = ['pending', 'settlement', 'capture', 'deny', 'cancel', 'expire', 'failure', 'refund', 'partial_refund', 'chargeback', 'partial_chargeback'];
            abort_unless(in_array($status, $allowed), 422, 'Status gateway tidak dikenal.');
            if ($status === 'capture' && ($actual['fraud_status'] ?? '') !== 'accept') $status = 'pending';
            $refunded = (int) ($actual['refund_amount'] ?? 0);
            $dedupe = hash('sha256', $a->order_id.'|'.$status.'|'.($actual['transaction_id'] ?? '').'|'.$refunded);
            DB::table('event_pembayaran')->insertOrIgnore(['percobaan_id' => $a->id, 'dedupe_key' => $dedupe, 'status_gateway' => $status, 'received_at' => now(), 'valid_signature' => true]);
            $event = DB::table('event_pembayaran')->where('dedupe_key', $dedupe)->lockForUpdate()->firstOrFail();
            if ($event->applied_at) return;
            $receipt = DB::table('kuitansi')->where('tagihan_id', $bill->id)->first();
            if (in_array($status, ['settlement', 'capture'])) {
                if (!$receipt) {
                    $hold = DB::table('reservasi_kamar')->where('pemesanan_id', $b->id)->first();
                    $late = $bill->jenis === 'awal' && (!$hold || !in_array($hold->status, ['ditahan', 'direkonsiliasi']) || in_array($b->status, ['dibatalkan', 'kedaluwarsa', 'ditolak']));
                    $this->receipt($bill, $b, $a, $dedupe, $late);
                    if ($late) $this->refundCase($a, 'Pembayaran sukses setelah alokasi dilepas.', 'LATE'.$a->order_id);
                    elseif ($bill->jenis === 'awal') {
                        $leaseId = DB::table('sewa')->insertGetId(['pemesanan_id' => $b->id,
                            'status' => $b->tanggal_mulai > now('Asia/Jakarta')->toDateString() ? 'terjadwal' : 'aktif', 'tanggal_mulai' => $b->tanggal_mulai,
                            'ambang_tunggakan_hari' => config('papikos.arrears_days')]);
                        DB::table('tagihan')->where('id', $bill->id)->update(['sewa_id' => $leaseId]);
                        DB::table('reservasi_kamar')->where('pemesanan_id', $b->id)->update(['status' => 'dikonversi']);
                        DB::table('pemesanan')->where('id', $b->id)->update(['status' => 'terbayar', 'versi' => $b->versi + 1]);
                        if ($b->deposit_snapshot > 0) DB::table('deposit')->insert(['sewa_id' => $leaseId, 'nominal_diterima' => $b->deposit_snapshot]);
                    }
                } elseif ((int) $receipt->percobaan_id !== $a->id) {
                    $this->ledger($a->id, 'EXTRA'.$a->order_id, [['kas_gateway', $a->nominal, 0], ['koreksi', 0, $a->nominal]]);
                    $this->refundCase($a, 'Pembayaran tambahan untuk tagihan yang sudah lunas.', 'EXTRA'.$a->order_id);
                }
            } elseif (in_array($status, ['refund', 'partial_refund', 'chargeback', 'partial_chargeback'])) {
                if (!$receipt) $this->receipt($bill, $b, $a, $dedupe.':received', true);
                $totalRefund = in_array($status, ['refund', 'chargeback']) ? (int) $a->nominal : $refunded;
                abort_unless($totalRefund > 0 && $totalRefund <= $a->nominal, 422, 'Nominal refund tidak sah.');
                $previous = DB::table('buku_besar')->where('percobaan_id', $a->id)->where('akun', 'refund_dibayar')->sum('debit');
                if ($totalRefund > $previous) $this->ledger($a->id, $dedupe, [['refund_dibayar', $totalRefund - $previous, 0], ['kas_gateway', 0, $totalRefund - $previous]]);
                if($totalRefund===(int)$a->nominal)app(MoneyLedger::class)->allocateFullRefund($a->id,'refund-allocation:'.$a->order_id,(int)$a->nominal);
                DB::table('tagihan')->where('id', $bill->id)->update(['status' => 'dipersengketakan']);
                $this->refundCase($a, 'Refund atau reversal gateway memerlukan tindak lanjut administrasi.', 'REVERSAL'.$a->order_id);
            } elseif (in_array($status, ['deny', 'cancel', 'expire', 'failure']) && !$receipt) {
                if ($b->status === 'pembatalan_diproses') $this->bookings->release($b, 'dibatalkan');
                elseif ($bill->jenis === 'awal' && CarbonImmutable::parse($b->tenggat_bayar)->isPast()) $this->bookings->release($b, 'kedaluwarsa');
            }
            // Once money has been received, a delayed pending/failure cannot undo it.
            $next = $receipt && !in_array($status, ['refund', 'partial_refund', 'chargeback', 'partial_chargeback']) ? $a->status : $status;
            DB::table('percobaan_pembayaran')->where('id', $a->id)->update(['status' => $next, 'needs_reconciliation' => false,
                'gateway_transaction_id' => $actual['transaction_id'] ?? $a->gateway_transaction_id]);
            DB::table('event_pembayaran')->where('id', $event->id)->update(['applied_at' => now()]);
            $this->events->record(null, 'status_pembayaran', 'percobaan:'.$a->id, $status);
        }, 3);
    }

    private function receipt(object $bill, object $b, object $a, string $key, bool $late): void
    {
        $rent = DB::table('rincian_tagihan')->where('tagihan_id', $bill->id)->where('jenis', 'sewa')->value('nominal');
        $deposit = (int) DB::table('rincian_tagihan')->where('tagihan_id', $bill->id)->where('jenis', 'deposit')->value('nominal');
        $fee = intdiv((int) $rent * (int) $b->komisi_basis_poin + 5000, 10000);
        $rows = $late ? [['kas_gateway', $bill->nominal, 0], ['koreksi', 0, $bill->nominal]] : [['kas_gateway', $bill->nominal, 0], ['utang_pemilik', 0, $rent - $fee], ['deposit_titipan', 0, $deposit], ['komisi', 0, $fee]];
        $this->ledger($a->id, $key, $rows);
        DB::table('tagihan')->where('id', $bill->id)->update(['status' => $late ? 'dipersengketakan' : 'lunas', 'paid_at' => now()]);
        DB::table('kuitansi')->insert(['tagihan_id' => $bill->id, 'percobaan_id' => $a->id, 'nomor' => 'PKINV'.strtoupper(Str::random(14)), 'issued_at' => now()]);
        $room = DB::table('tipe_kamar')->find($b->tipe_kamar_id); $owner = DB::table('kos')->where('id', $room->kos_id)->value('pemilik_id');
        $this->events->notify([$b->penyewa_id, $owner], 'paid:'.$bill->id, 'Pembayaran diterima', $late ? 'Dana diterima dan memerlukan tindak lanjut refund; kamar tidak dialokasikan.' : 'Tagihan '.$bill->periode.' lunas. Kuitansi tersedia.', 'tenant-payments');
    }

    private function ledger(int $attemptId, string $key, array $rows): void
    {
        app(MoneyLedger::class)->post($attemptId,$key,$rows);
    }

    private function refundCase(object $a, string $reason, string $reference): void
    {
        DB::table('kasus_refund')->insertOrIgnore(['percobaan_id' => $a->id, 'alasan' => $reason, 'nominal' => $a->nominal, 'status' => 'ditinjau', 'reference' => $reference]);
    }

    public function reconcile(int $attemptId, bool $cancel = false): bool
    {
        $a = DB::table('percobaan_pembayaran')->find($attemptId); abort_unless($a, 404);
        if ($cancel) { try { $this->gateway->cancel($a->order_id); } catch (\Throwable $e) { report($e); } }
        try {
            $status = $this->gateway->status($a->order_id);
            if ($status) { $this->apply($a->id, $status); return true; }
        } catch (\Throwable $e) { report($e); }
        DB::table('percobaan_pembayaran')->where('id', $a->id)->update(['needs_reconciliation' => true]);
        return false;
    }
}

<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpKernel\Exception\HttpException;

class MidtransGateway
{
    public function configured(): bool { return (bool) config('papikos.midtrans.server_key') && (bool) config('papikos.midtrans.client_key'); }
    public function coreUrl(): string { return config('papikos.midtrans.production') ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2'; }
    private function client()
    {
        if (!$this->configured()) throw new HttpException(503, 'Pembayaran belum tersedia. Pengelola perlu mengaktifkan layanan pembayaran.');
        return Http::acceptJson()->withBasicAuth(config('papikos.midtrans.server_key'), '')->connectTimeout(5)->timeout(15);
    }
    public function checkout(object $attempt, object $user): array
    {
        $url = config('papikos.midtrans.production') ? 'https://app.midtrans.com/snap/v1/transactions' : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
        $response = $this->client()->post($url, [
            'transaction_details' => ['order_id' => $attempt->order_id, 'gross_amount' => (int) $attempt->nominal],
            'customer_details' => ['first_name' => $user->nama, 'email' => $user->email, 'phone' => $user->hp],
            'expiry' => ['start_time' => now('Asia/Jakarta')->format('Y-m-d H:i:s O'), 'unit' => 'minutes', 'duration' => max(1, (int) now()->diffInMinutes($attempt->expires_at, false))],
        ])->throw()->json();
        abort_unless(isset($response['token']) && is_string($response['token']), 502, 'Respons layanan pembayaran tidak sah.');
        return $response;
    }
    public function status(string $order): ?array
    {
        $r = $this->client()->get($this->coreUrl().'/'.rawurlencode($order).'/status');
        if ($r->status() === 404) return null;
        $data = $r->throw()->json();
        if (($data['status_code'] ?? '') === '404') return null;
        abort_unless(isset($data['transaction_status'], $data['order_id'], $data['gross_amount']), 502, 'Status pembayaran belum dapat dipastikan.');
        return $data;
    }
    public function cancel(string $order): void { $this->client()->post($this->coreUrl().'/'.rawurlencode($order).'/cancel')->throw(); }
    public function verify(array $payload): bool
    {
        $key = config('papikos.midtrans.server_key');
        if (!$key || !isset($payload['order_id'], $payload['status_code'], $payload['gross_amount'], $payload['signature_key'])) return false;
        return hash_equals(hash('sha512', $payload['order_id'].$payload['status_code'].$payload['gross_amount'].$key), (string) $payload['signature_key']);
    }
}

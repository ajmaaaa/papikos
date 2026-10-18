<?php

namespace App\Services;

use App\Models\Pengguna;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BookingService
{
    public function __construct(private BusinessEvents $events) {}

    public static function reject(string $message): never
    {
        throw ValidationException::withMessages(['action' => $message]);
    }

    public function role(Pengguna $user, string $role): void
    {
        abort_unless($user->peran === $role, 403, 'Anda tidak memiliki izin untuk tindakan ini.');
    }

    public function availability(int $roomId): object
    {
        // Locking reads see the latest committed allocations after waiting for
        // the room lock, including under MySQL REPEATABLE READ isolation.
        if (DB::transactionLevel() > 0) {
            $room = DB::table('tipe_kamar')->where('id', $roomId)->lockForUpdate()->firstOrFail();
            $allocated = DB::table('sewa')->join('pemesanan', 'pemesanan.id', '=', 'sewa.pemesanan_id')->where('pemesanan.tipe_kamar_id', $roomId)->whereIn('sewa.status', ['terjadwal', 'aktif'])->lockForUpdate()->get(['sewa.id'])->count();
            $held = DB::table('reservasi_kamar')->join('pemesanan', 'pemesanan.id', '=', 'reservasi_kamar.pemesanan_id')->where('pemesanan.tipe_kamar_id', $roomId)->whereIn('reservasi_kamar.status', ['ditahan', 'direkonsiliasi'])->lockForUpdate()->get(['reservasi_kamar.id'])->count();
            return (object) ['tipe_kamar_id' => $roomId, 'dialokasikan' => $allocated, 'ditahan' => $held, 'tersedia' => max(0, $room->kapasitas - $allocated - $held)];
        }
        return DB::table('ketersediaan')->where('tipe_kamar_id', $roomId)->firstOrFail();
    }

    public function create(Pengguna $user, array $data): object
    {
        $this->role($user, 'penyewa');
        return DB::transaction(function () use ($user, $data) {
            $account=DB::table('pengguna')->where('id', $user->id)->lockForUpdate()->firstOrFail();
            if (!$account->hp_verified_at || DB::table('verifikasi_identitas')->where('pengguna_id',$user->id)->orderByDesc('id')->value('status')!=='sesuai') self::reject('Lengkapi identitas dan verifikasi nomor HP melalui pengaturan akun sebelum mengajukan kos.');
            $key = $user->id.':'.$data['requestKey'];
            $existing = DB::table('pemesanan')->where('idempotency_key', $key)->first();
            if ($existing) {
                if ((int) $existing->tipe_kamar_id !== (int) $data['roomTypeId'] || $existing->tanggal_mulai !== $data['startDate']) self::reject('Kunci permintaan telah digunakan untuk pemesanan lain.');
                return $existing;
            }
            $room = DB::table('tipe_kamar')->where('id', $data['roomTypeId'])->lockForUpdate()->firstOrFail();
            $kos = DB::table('kos')->where('id', $room->kos_id)->lockForUpdate()->firstOrFail();
            if ($room->archived_at || $kos->archived_at || !$kos->terlihat || $kos->verifikasi !== 'terverifikasi') self::reject('Kos ini tidak menerima pemesanan.');
            if ($this->availability($room->id)->tersedia < 1) self::reject('Kamar tidak tersedia.');
            $id = DB::table('pemesanan')->insertGetId([
                'penyewa_id' => $user->id, 'tipe_kamar_id' => $room->id, 'kode' => 'PK'.strtoupper(Str::random(12)),
                'idempotency_key' => $key, 'tanggal_mulai' => $data['startDate'], 'harga_snapshot' => $room->harga_bulanan,
                'deposit_snapshot' => $room->deposit, 'komisi_basis_poin' => config('papikos.commission_bps'),
                'status' => 'menunggu_konfirmasi', 'tenggat_konfirmasi' => now()->addHours(config('papikos.confirmation_hours')),
                'alasan' => $data['notes'] ?? '', 'versi' => 1,
            ]);
            $this->events->record($user->id, 'ajukan_pemesanan', 'pemesanan:'.$id);
            $this->events->notify([$kos->pemilik_id], 'booking:'.$id.':created', 'Pengajuan pemesanan baru', $user->nama.' mengajukan pemesanan '.$kos->nama, 'owner-bookings');
            return DB::table('pemesanan')->find($id);
        }, 3);
    }

    public function respond(Pengguna $user, int $id, string $action, string $reason, ?int $version): void
    {
        $this->role($user, 'pemilik');
        DB::transaction(function () use ($user, $id, $action, $reason, $version) {
            $booking = DB::table('pemesanan')->find($id); abort_unless($booking, 404);
            DB::table('tipe_kamar')->where('id', $booking->tipe_kamar_id)->lockForUpdate()->firstOrFail();
            $booking = DB::table('pemesanan')->where('id', $id)->lockForUpdate()->firstOrFail();
            $room = DB::table('tipe_kamar')->find($booking->tipe_kamar_id); $kos = DB::table('kos')->where('id', $room->kos_id)->lockForUpdate()->firstOrFail();
            abort_unless((int) $kos->pemilik_id === $user->id, 403);
            if ($booking->status !== 'menunggu_konfirmasi' || CarbonImmutable::parse($booking->tenggat_konfirmasi)->isPast()) self::reject('Pemesanan sudah diproses atau melewati tenggat konfirmasi.');
            if ($version !== null && $version !== (int) $booking->versi) self::reject('Data berubah. Muat ulang sebelum mengambil keputusan.');
            if ($action === 'reject') {
                if (!trim($reason)) self::reject('Alasan penolakan wajib diisi.');
                DB::table('pemesanan')->where('id', $id)->update(['status' => 'ditolak', 'alasan' => $reason, 'versi' => $booking->versi + 1]);
            } else {
                if ($room->archived_at || $kos->archived_at || $kos->verifikasi !== 'terverifikasi') self::reject('Kos atau tipe kamar sudah tidak layak dikonfirmasi.');
                if ($this->availability($room->id)->tersedia < 1) self::reject('Kapasitas berubah. Kamar terakhir sudah dialokasikan.');
                $deadline = now()->addHours(config('papikos.payment_hours'));
                DB::table('pemesanan')->where('id', $id)->update(['status' => 'dikonfirmasi', 'tenggat_bayar' => $deadline, 'versi' => $booking->versi + 1]);
                DB::table('reservasi_kamar')->insert(['pemesanan_id' => $id, 'status' => 'ditahan', 'expires_at' => $deadline]);
                $bill = DB::table('tagihan')->insertGetId(['pemesanan_id' => $id, 'jenis' => 'awal', 'periode' => substr($booking->tanggal_mulai, 0, 7),
                    'nominal' => $booking->harga_snapshot + $booking->deposit_snapshot, 'status' => 'belum_lunas', 'due_at' => $deadline]);
                DB::table('rincian_tagihan')->insert([
                    ['tagihan_id' => $bill, 'jenis' => 'sewa', 'nominal' => $booking->harga_snapshot],
                    ['tagihan_id' => $bill, 'jenis' => 'deposit', 'nominal' => $booking->deposit_snapshot],
                ]);
            }
            $this->events->record($user->id, $action === 'accept' ? 'terima_pemesanan' : 'tolak_pemesanan', 'pemesanan:'.$id, $reason);
            $this->events->notify([$booking->penyewa_id], 'booking:'.$id.':'.$action, 'Hasil pemesanan', $action === 'accept' ? 'Pemesanan diterima. Tagihan awal tersedia sampai tenggat pembayaran.' : 'Pemesanan ditolak: '.$reason, 'tenant-bookings');
        }, 3);
    }

    public function cancel(Pengguna $user, int $id): ?int
    {
        $this->role($user, 'penyewa');
        return DB::transaction(function () use ($user, $id) {
            $b = DB::table('pemesanan')->find($id); abort_unless($b, 404);
            DB::table('tipe_kamar')->where('id', $b->tipe_kamar_id)->lockForUpdate()->firstOrFail();
            $b = DB::table('pemesanan')->where('id', $id)->lockForUpdate()->firstOrFail();
            abort_unless((int) $b->penyewa_id === $user->id, 403);
            if ($b->status === 'dibatalkan') return null;
            if (!in_array($b->status, ['menunggu_konfirmasi', 'dikonfirmasi', 'pembatalan_diproses'])) self::reject('Pemesanan ini tidak dapat dibatalkan.');
            $bills = DB::table('tagihan')->where('pemesanan_id', $id)->lockForUpdate()->get();
            if ($bills->contains('status', 'lunas')) self::reject('Pemesanan yang sudah dibayar tidak dapat dibatalkan. Gunakan pengajuan keluar.');
            $attempt = DB::table('percobaan_pembayaran')->whereIn('tagihan_id', $bills->pluck('id'))->whereIn('status', ['dibuat', 'tidak_pasti', 'pending'])->lockForUpdate()->first();
            if ($attempt) {
                DB::table('pemesanan')->where('id', $id)->update(['status' => 'pembatalan_diproses', 'versi' => $b->versi + 1]);
                DB::table('reservasi_kamar')->where('pemesanan_id', $id)->update(['status' => 'direkonsiliasi']);
                DB::table('percobaan_pembayaran')->where('id', $attempt->id)->update(['needs_reconciliation' => true]);
                $owner = DB::table('tipe_kamar')->join('kos', 'kos.id', '=', 'tipe_kamar.kos_id')->where('tipe_kamar.id', $b->tipe_kamar_id)->value('kos.pemilik_id');
                foreach ([[$b->penyewa_id, 'tenant-bookings'], [$owner, 'owner-bookings']] as [$recipient, $link]) {
                    $this->events->notify([$recipient], 'booking:'.$id.':pembatalan_diproses', 'Pembatalan sedang diperiksa', 'Pembatalan pemesanan '.$b->kode.' menunggu kepastian pembayaran. Kamar tetap ditahan sampai rekonsiliasi selesai.', $link);
                }
                return $attempt->id;
            }
            $this->release($b, 'dibatalkan');
            $this->events->record($user->id, 'batalkan_pemesanan', 'pemesanan:'.$id);
            return null;
        }, 3);
    }

    public function release(object $booking, string $status): void
    {
        DB::table('pemesanan')->where('id', $booking->id)->update(['status' => $status, 'versi' => $booking->versi + 1]);
        DB::table('reservasi_kamar')->where('pemesanan_id', $booking->id)->whereIn('status', ['ditahan', 'direkonsiliasi'])->update(['status' => 'dilepas', 'released_at' => now()]);
        DB::table('tagihan')->where('pemesanan_id', $booking->id)->where('status', 'belum_lunas')->update(['status' => 'ditutup']);
        $room = DB::table('tipe_kamar')->find($booking->tipe_kamar_id);
        $kos = DB::table('kos')->find($room->kos_id);
        $title = $status === 'dibatalkan' ? 'Pemesanan dibatalkan' : 'Pemesanan kedaluwarsa';
        $message = 'Pemesanan '.$booking->kode.' '.$status.'. Reservasi dilepas dan tagihan yang belum lunas ditutup.';
        foreach ([[$booking->penyewa_id, 'tenant-bookings'], [$kos->pemilik_id, 'owner-bookings']] as [$recipient, $link]) {
            $this->events->notify([$recipient], 'booking:'.$booking->id.':'.$status, $title, $message, $link);
        }
    }
}

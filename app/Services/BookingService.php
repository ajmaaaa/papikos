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
            if ($account->status!=='aktif') self::reject('Hanya akun penyewa aktif yang dapat mengajukan kos.');
            $key = $user->id.':'.$data['requestKey'];
            $existing = DB::table('pemesanan')->where('idempotency_key', $key)->first();
            if ($existing) {
                if ((int) $existing->tipe_kamar_id !== (int) $data['roomTypeId'] || $existing->tanggal_mulai !== $data['startDate']) self::reject('Kunci permintaan telah digunakan untuk pemesanan lain.');
                return $existing;
            }
            if (!BookingProfile::complete($account)) {
                throw ValidationException::withMessages(['profile' => 'Isi nama dan verifikasi nomor HP sebelum mengajukan kos.']);
            }
            $room = DB::table('tipe_kamar')->where('id', $data['roomTypeId'])->lockForUpdate()->firstOrFail();
            $kos = DB::table('kos')->where('id', $room->kos_id)->lockForUpdate()->firstOrFail();
            if ($room->archived_at || $kos->archived_at || !$kos->terlihat || $kos->verifikasi !== 'terverifikasi') self::reject('Kos ini tidak menerima pemesanan.');
            if ($this->availability($room->id)->tersedia < 1) self::reject('Kamar tidak tersedia.');
            $id = DB::table('pemesanan')->insertGetId([
                'penyewa_id' => $user->id, 'tipe_kamar_id' => $room->id, 'kode' => 'PK'.strtoupper(Str::random(12)),
                'idempotency_key' => $key, 'tanggal_mulai' => $data['startDate'], 'harga_snapshot' => $room->harga_bulanan,
                'deposit_snapshot' => $room->deposit, 'komisi_basis_poin' => config('papikos.commission_bps'),
                'kebijakan_pembatalan_snapshot' => json_encode(config('papikos.scheduled_cancellation')),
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

    public function cancel(Pengguna $user, int $id, ?string $quoteToken=null): ?int
    {
        $this->role($user, 'penyewa');
        return DB::transaction(function () use ($user, $id, $quoteToken) {
            $b = DB::table('pemesanan')->find($id); abort_unless($b, 404);
            DB::table('tipe_kamar')->where('id', $b->tipe_kamar_id)->lockForUpdate()->firstOrFail();
            $b = DB::table('pemesanan')->where('id', $id)->lockForUpdate()->firstOrFail();
            abort_unless((int) $b->penyewa_id === $user->id, 403);
            if ($b->status === 'dibatalkan') return null;
            if ($b->status === 'terbayar') {
                $this->cancelScheduled($user,$b,$quoteToken);
                return null;
            }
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

    public function cancellationPreview(Pengguna $user,int $id):array
    {
        $this->role($user,'penyewa');
        return DB::transaction(function()use($user,$id){
            $b=DB::table('pemesanan')->find($id);abort_unless($b,404);
            DB::table('tipe_kamar')->where('id',$b->tipe_kamar_id)->lockForUpdate()->firstOrFail();
            $b=DB::table('pemesanan')->where('id',$id)->lockForUpdate()->firstOrFail();
            abort_unless((int)$b->penyewa_id===$user->id,403);
            if($b->status==='terbayar')return $this->scheduledCancellationData($b)['quote'];
            if(!in_array($b->status,['menunggu_konfirmasi','dikonfirmasi','pembatalan_diproses']))self::reject('Pemesanan ini tidak dapat dibatalkan.');
            return ['paid'=>false,'fee'=>0,'rentRefund'=>0,'depositRefund'=>0,'totalRefund'=>0,'tier'=>'unpaid','feeBps'=>0];
        },3);
    }

    private function scheduledCancellationData(object $b):array
    {
        $lease=DB::table('sewa')->where('pemesanan_id',$b->id)->lockForUpdate()->first();
        if(!$lease||$lease->status!=='terjadwal')self::reject('Pembatalan setelah pembayaran hanya untuk sewa terjadwal sebelum tanggal mulai. Gunakan pengajuan keluar untuk sewa aktif.');
        $bill=DB::table('tagihan')->where('pemesanan_id',$b->id)->where('jenis','awal')->lockForUpdate()->first();
        if(!$bill||$bill->status!=='lunas'||!$bill->paid_at)self::reject('Pembayaran awal belum dapat dipastikan untuk pembatalan.');
        $receipt=DB::table('kuitansi')->where('tagihan_id',$bill->id)->lockForUpdate()->first();
        $attempt=$receipt?DB::table('percobaan_pembayaran')->where('id',$receipt->percobaan_id)->lockForUpdate()->first():null;
        if(!$attempt||!in_array($attempt->status,['settlement','capture'])||(int)$bill->nominal!==(int)$b->harga_snapshot+(int)$b->deposit_snapshot)self::reject('Bukti pembayaran awal tidak sah untuk pembatalan.');
        if(DB::table('kasus_refund')->where('percobaan_id',$attempt->id)->where('status','<>','ditolak')->lockForUpdate()->exists())self::reject('Pembayaran ini sudah memiliki kasus refund. Hubungi pengelola untuk peninjauan.');
        $deposit=DB::table('deposit')->where('sewa_id',$lease->id)->lockForUpdate()->first();
        if((int)$b->deposit_snapshot>0){
            if(!$deposit||(int)$deposit->nominal_diterima!==(int)$b->deposit_snapshot)self::reject('Deposit awal tidak sesuai dengan pembayaran. Hubungi pengelola.');
            if(DB::table('pengembalian_deposit')->where('deposit_id',$deposit->id)->lockForUpdate()->exists())self::reject('Deposit sudah diproses. Pembatalan tidak dapat mengembalikan deposit dua kali.');
        }
        if($this->ledgerBalance((int)$attempt->id,'deposit_titipan')!==(int)$b->deposit_snapshot)self::reject('Saldo deposit tidak sesuai. Hubungi pengelola.');
        try{
            $policy=$b->kebijakan_pembatalan_snapshot?json_decode($b->kebijakan_pembatalan_snapshot,true,512,JSON_THROW_ON_ERROR):config('papikos.scheduled_cancellation');
            if(!is_array($policy))throw new \InvalidArgumentException('Snapshot kebijakan pembatalan tidak sah.');
            $quote=ScheduledCancellationCalculator::calculate(CarbonImmutable::now('UTC'),$lease->tanggal_mulai,CarbonImmutable::parse($bill->paid_at,'UTC'),(int)$b->harga_snapshot,(int)$b->deposit_snapshot,$policy);
        }catch(\InvalidArgumentException|\JsonException $e){self::reject($e->getMessage());}
        $quote+=['paid'=>true,'commissionOnFee'=>(bool)($policy['commission_on_fee']??false),'commissionBps'=>(int)$b->komisi_basis_poin];
        $quote['commissionAmount']=$quote['commissionOnFee']?intdiv($quote['fee']*(int)$b->komisi_basis_poin+5000,10000):0;
        $quote['quoteToken']=hash('sha256',json_encode([$b->id,(int)$b->versi,$policy,$quote]));
        return compact('lease','bill','attempt','policy','quote');
    }

    private function ledgerBalance(int $attemptId,string $account):int
    {
        $q=DB::table('buku_besar')->where('percobaan_id',$attemptId)->where('akun',$account);
        return (int)(clone$q)->sum('kredit')-(int)(clone$q)->sum('debit');
    }

    private function allocateScheduledCancellation(object $attempt,array $quote):int
    {
        $commissionKeep=(int)$quote['commissionAmount'];
        $ownerKeep=(int)$quote['fee']-$commissionKeep;
        $paidOut=(int)DB::table('pencairan')->where('percobaan_id',$attempt->id)->where('status','berhasil')->sum('nominal');
        $targets=['utang_pemilik'=>max(0,$ownerKeep-$paidOut),'komisi'=>$commissionKeep,'deposit_titipan'=>0];
        $rows=[];
        foreach($targets as$account=>$target){
            $delta=$this->ledgerBalance((int)$attempt->id,$account)-$target;
            if($delta>0)$rows[]=[$account,$delta,0];
            elseif($delta<0)$rows[]=[$account,0,-$delta];
        }
        $net=0;foreach($rows as[$account,$debit,$credit])$net+=$debit-$credit;
        $refund=(int)$quote['totalRefund'];
        $difference=$refund-$net;
        if($difference>0)$rows[]=['koreksi',$difference,0];
        elseif($difference<0)$rows[]=['koreksi',0,-$difference];
        if($refund>0)$rows[]=['refund_dibayar',0,$refund];
        // Same key as full refunds so FinanceController never allocates the same receipt twice.
        app(MoneyLedger::class)->post((int)$attempt->id,'refund-allocation:'.$attempt->order_id,$rows);
        return max(0,$difference);
    }

    private function cancelScheduled(Pengguna $user,object $b,?string $quoteToken):void
    {
        ['lease'=>$lease,'attempt'=>$attempt,'policy'=>$policy,'quote'=>$quote]=$this->scheduledCancellationData($b);
        if($quoteToken===null||!hash_equals($quote['quoteToken'],$quoteToken))self::reject('Tinjau dan konfirmasi pratinjau biaya terbaru sebelum membatalkan.');
        $refundId=null;
        if($quote['totalRefund']>0){
            $reference='CANCEL:'.$b->id;
            DB::table('kasus_refund')->insertOrIgnore(['percobaan_id'=>$attempt->id,'reference'=>$reference,'nominal'=>$quote['totalRefund'],'status'=>'ditinjau',
                'alasan'=>'Pembatalan sewa terjadwal '.$b->kode.'. Biaya batal Rp '.number_format($quote['fee'],0,',','.').'; deposit kembali penuh Rp '.number_format($quote['depositRefund'],0,',','.').'. Menunggu peninjauan dan proses operator.']);
            $case=DB::table('kasus_refund')->where('reference',$reference)->lockForUpdate()->firstOrFail();
            if((int)$case->percobaan_id!==(int)$attempt->id||(int)$case->nominal!==$quote['totalRefund'])self::reject('Kasus refund tidak sesuai dengan pembatalan ini.');
            $refundId=(int)$case->id;
        }
        $recovery=$this->allocateScheduledCancellation($attempt,$quote);
        $result=$quote+['refundCaseId'=>$refundId,'ledgerAllocated'=>true,'recoveryAmount'=>$recovery,'cancelledAt'=>CarbonImmutable::now('UTC')->toIso8601String()];
        DB::table('sewa')->where('id',$lease->id)->update(['status'=>'dibatalkan','alasan_akhir'=>'Pembatalan sebelum tanggal mulai oleh penyewa.']);
        DB::table('reservasi_kamar')->where('pemesanan_id',$b->id)->whereIn('status',['ditahan','direkonsiliasi','dikonversi'])->update(['status'=>'dilepas','released_at'=>now()]);
        DB::table('pemesanan')->where('id',$b->id)->update(['status'=>'dibatalkan','versi'=>$b->versi+1,'kebijakan_pembatalan_snapshot'=>json_encode($policy),'hasil_pembatalan_snapshot'=>json_encode($result)]);
        $this->events->record($user->id,'batalkan_sewa_terjadwal','pemesanan:'.$b->id,json_encode($result));
        $owner=DB::table('tipe_kamar')->join('kos','kos.id','=','tipe_kamar.kos_id')->where('tipe_kamar.id',$b->tipe_kamar_id)->value('kos.pemilik_id');
        $message='Pemesanan '.$b->kode.' dibatalkan. Biaya batal Rp '.number_format($quote['fee'],0,',','.').'; total pengembalian Rp '.number_format($quote['totalRefund'],0,',','.').', termasuk deposit penuh. Pengembalian menunggu proses operator, belum ditransfer.';
        foreach([[$b->penyewa_id,'tenant-bookings'],[$owner,'owner-bookings']]as[$recipient,$link])$this->events->notify([$recipient],'booking:'.$b->id.':dibatalkan','Sewa terjadwal dibatalkan',$message,$link);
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

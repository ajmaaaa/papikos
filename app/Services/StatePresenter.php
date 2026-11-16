<?php

namespace App\Services;

use App\Models\Pengguna;
use Illuminate\Support\Facades\DB;

class StatePresenter
{
    private function iso(?string $date):?string{return $date?\Carbon\CarbonImmutable::parse($date,'UTC')->toIso8601String():null;}
    public function user(object $u, bool $private = false): array
    {
        $v=DB::table('verifikasi_identitas')->where('pengguna_id',$u->id)->orderByDesc('id')->first();
        return ['id'=>(string)$u->id,'name'=>$u->nama,'role'=>['penyewa'=>'tenant','pemilik'=>'owner','admin'=>'admin'][$u->peran],
            'email'=>$private?$u->email:null,'phone'=>$private?$u->hp:null,'status'=>$u->status==='aktif'?'active':($u->status==='tertunda'?'pending':'inactive'),
            'joinedAt'=>substr($u->created_at,0,10),'avatar'=>'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
            'identityMode'=>$v?->mode,'identityVerified'=>$v?->status==='sesuai','isVerifiedDukcapil'=>$v?->status==='sesuai'&&$v?->mode==='produksi','isPhoneVerified'=>(bool)$u->hp_verified_at,'profileComplete'=>(bool)$u->hp_verified_at && $v?->status==='sesuai'];
    }

    public function bootstrap(?Pengguna $user): array
    {
        if ($user) $user->refresh();
        $query=DB::table('pemesanan')->join('tipe_kamar','tipe_kamar.id','=','pemesanan.tipe_kamar_id')->join('kos','kos.id','=','tipe_kamar.kos_id')->select('pemesanan.*','kos.id as kos_id','kos.pemilik_id');
        if (!$user) $query->whereRaw('1=0');
        elseif ($user->peran==='penyewa') $query->where('pemesanan.penyewa_id',$user->id);
        elseif ($user->peran==='pemilik') $query->where('kos.pemilik_id',$user->id);
        $bookings=$query->get();$bookingIds=$bookings->pluck('id');
        $created=DB::table('audit_log')->where('aksi','ajukan_pemesanan')->whereIn('objek',$bookingIds->map(fn($id)=>'pemesanan:'.$id))->get()->keyBy('objek');
        $leases=DB::table('sewa')->whereIn('pemesanan_id',$bookingIds)->get()->keyBy('pemesanan_id');
        $exits=DB::table('pengajuan_keluar')->whereIn('sewa_id',$leases->pluck('id'))->orderBy('id')->get()->keyBy('sewa_id');
        $deposits=DB::table('deposit')->whereIn('sewa_id',$leases->pluck('id'))->get()->keyBy('sewa_id');
        $returns=DB::table('pengembalian_deposit')->whereIn('deposit_id',$deposits->pluck('id'))->get()->keyBy('deposit_id');
        $bills=DB::table('tagihan')->whereIn('pemesanan_id',$bookingIds)->orderByDesc('due_at')->get();
        $receiptRows=DB::table('kuitansi')->whereIn('tagihan_id',$bills->pluck('id'))->get()->keyBy('tagihan_id');
        $attempts=DB::table('percobaan_pembayaran')->whereIn('tagihan_id',$bills->pluck('id'))->get()->keyBy('id');
        $items=DB::table('rincian_tagihan')->whereIn('tagihan_id',$bills->pluck('id'))->get()->groupBy('tagihan_id');
        $ledger=DB::table('buku_besar')->whereIn('percobaan_id',$attempts->keys())->get()->groupBy('percobaan_id');
        $payouts=DB::table('pencairan')->whereIn('percobaan_id',$attempts->keys())->get();
        $refunds=DB::table('kasus_refund')->whereIn('percobaan_id',$attempts->keys())->get();
        $kosQuery=DB::table('kos');
        if (!$user || $user->peran!=='admin') $kosQuery->where(function ($q) use ($user,$bookings) {
            $q->where(fn ($pub)=>$pub->where('verifikasi','terverifikasi')->where('terlihat',true)->whereNull('archived_at'));
            if ($user?->peran==='pemilik') $q->orWhere('pemilik_id',$user->id);
            if ($user) $q->orWhereIn('id',$bookings->pluck('kos_id'));
        });
        $properties=$kosQuery->get();$propertyIds=$properties->pluck('id');
        $rooms=DB::table('tipe_kamar')->whereIn('kos_id',$propertyIds)->get()->groupBy('kos_id');
        $availability=DB::table('ketersediaan')->whereIn('tipe_kamar_id',$rooms->flatten(1)->pluck('id'))->get()->keyBy('tipe_kamar_id');
        $activeCounts=DB::table('sewa')->join('pemesanan','pemesanan.id','=','sewa.pemesanan_id')->where('sewa.status','aktif')->whereIn('pemesanan.tipe_kamar_id',$availability->keys())->groupBy('pemesanan.tipe_kamar_id')->selectRaw('pemesanan.tipe_kamar_id,COUNT(*) AS jumlah')->get()->keyBy('tipe_kamar_id');
        $photos=DB::table('foto_kos')->whereIn('kos_id',$propertyIds)->orderBy('urutan')->get()->groupBy('kos_id');
        $reviewQuery=DB::table('ulasan')->join('sewa','sewa.id','=','ulasan.sewa_id')->join('pemesanan','pemesanan.id','=','sewa.pemesanan_id')->join('tipe_kamar','tipe_kamar.id','=','pemesanan.tipe_kamar_id')->join('pengguna','pengguna.id','=','pemesanan.penyewa_id')->whereIn('tipe_kamar.kos_id',$propertyIds)->select('ulasan.*','tipe_kamar.kos_id','pemesanan.id as booking_id','pengguna.nama as tenant_name','pengguna.id as tenant_id');
        if ($user?->peran!=='admin') $reviewQuery->where('ulasan.status','terlihat');
        $reviews=$reviewQuery->get();
        $visibleRatings=$reviews->where('status','terlihat')->groupBy('kos_id');
        $peopleIds=$properties->pluck('pemilik_id')->merge($bookings->pluck('penyewa_id'))->merge($bookings->pluck('pemilik_id'))->unique();
        $people=DB::table('pengguna')->when($user?->peran!=='admin',fn($q)=>$q->whereIn('id',$peopleIds))->get()->keyBy('id');
        $kosDtos=$properties->map(function ($k) use ($rooms,$availability,$activeCounts,$photos,$visibleRatings,$people) {
            $rating=$visibleRatings->get($k->id,collect());
            return ['id'=>(string)$k->id,'ownerId'=>(string)$k->pemilik_id,'ownerName'=>$people->get($k->pemilik_id)?->nama,'name'=>$k->nama,'address'=>$k->alamat,'district'=>$k->kecamatan,'subdistrict'=>$k->kelurahan,
                'type'=>ucfirst($k->tipe),'description'=>$k->deskripsi,'rules'=>json_decode($k->peraturan,true)??[$k->peraturan], 'contactPhone'=>$k->kontak,
                'lat'=>(float)$k->lat,'lng'=>(float)$k->lng,'status'=>$k->archived_at?'archived':($k->verifikasi==='terverifikasi'?($k->terlihat?'verified':'inactive'):['menunggu'=>'pending','draft'=>'draft','ditolak'=>'rejected'][$k->verifikasi]),
                'verificationNote'=>$k->alasan_verifikasi??'','version'=>(int)$k->versi,'rating'=>round((float)$rating->avg('rating'),1),'reviewCount'=>$rating->count(),
                'images'=>$photos->get($k->id,collect())->pluck('url')->all(),'generalFacilities'=>json_decode($k->fasilitas_umum_json??'[]',true),
                'roomTypes'=>$rooms->get($k->id,collect())->whereNull('archived_at')->map(function ($rt) use ($availability,$activeCounts) {
                    $a=$availability->get($rt->id);$active=(int)($activeCounts->get($rt->id)?->jumlah??0);
                    return ['id'=>(string)$rt->id,'name'=>$rt->nama,'pricePerMonth'=>(int)$rt->harga_bulanan,'depositAmount'=>(int)$rt->deposit,'totalRooms'=>(int)$rt->kapasitas,
                        'occupiedRooms'=>$active,'scheduledRooms'=>(int)($a?->dialokasikan??0)-$active,'allocatedRooms'=>(int)($a?->dialokasikan??0),'heldRooms'=>(int)($a?->ditahan??0),'availableRooms'=>(int)($a?->tersedia??0),'facilities'=>json_decode($rt->fasilitas_json,true)];
                })->values()->all()];
        });
        $bookingDtos=$bookings->map(function ($b) use ($leases,$exits,$deposits,$returns,$bills,$receiptRows,$people,$created,$refunds) {
            $s=$leases->get($b->id);$e=$s?$exits->get($s->id):null;$dep=$s?$deposits->get($s->id):null;$ret=$dep?$returns->get($dep->id):null;
            $ownBills=$bills->where('pemesanan_id',$b->id);$unpaid=$ownBills->where('status','belum_lunas')->sortBy('due_at')->first();$displayBill=$unpaid??$ownBills->first();
            $status=['menunggu_konfirmasi'=>'pending','dikonfirmasi'=>'confirmed_waiting_payment','pembatalan_diproses'=>'cancelling','ditolak'=>'rejected','dibatalkan'=>'cancelled','kedaluwarsa'=>'expired','terbayar'=>'active'][$b->status];
            if ($s) $status=$s->status==='dibatalkan'?'cancelled':($s->status==='selesai'?'completed':($s->status==='terjadwal'?'scheduled':($e&&in_array($e->status,['menunggu','disetujui'])?'move_out_requested':'active')));
            $cancellation=$b->hasil_pembatalan_snapshot?json_decode($b->hasil_pembatalan_snapshot,true):null;
            if($cancellation)$cancellation['refundStatus']=isset($cancellation['refundCaseId'])?($refunds->firstWhere('id',$cancellation['refundCaseId'])?->status??'ditinjau'):'tidak_diperlukan';
            return ['id'=>(string)$b->id,'bookingCode'=>$b->kode,'kosId'=>(string)$b->kos_id,'roomTypeId'=>(string)$b->tipe_kamar_id,'tenantId'=>(string)$b->penyewa_id,'ownerId'=>(string)$b->pemilik_id,'tenantName'=>$people->get($b->penyewa_id)?->nama,
                'roomNumber'=>'Alokasi tipe kamar','startDate'=>$b->tanggal_mulai,'monthlyPrice'=>(int)$b->harga_snapshot,'depositAmount'=>(int)$b->deposit_snapshot,'totalInitialAmount'=>(int)$b->harga_snapshot+(int)$b->deposit_snapshot,
                'status'=>$status,'rawStatus'=>$b->status,'leaseStatus'=>$s?->status,'version'=>(int)$b->versi,'notes'=>$b->alasan??'','rejectionReason'=>$b->alasan??'','confirmationDeadline'=>$this->iso($b->tenggat_konfirmasi),'paymentDeadline'=>$this->iso($b->tenggat_bayar),
                'cancellationResult'=>$cancellation,
                'createdAt'=>$this->iso($created->get('pemesanan:'.$b->id)?->created_at??$b->tenggat_konfirmasi),'paymentStatus'=>$receiptRows->has($ownBills->where('jenis','awal')->first()?->id)?'paid':'unpaid',
                'currentBillId'=>$unpaid?(string)$unpaid->id:null,'currentBillAmount'=>$unpaid?(int)$unpaid->nominal:0,'currentBillDueDate'=>$this->iso($displayBill?->due_at),'currentBillStatus'=>$unpaid?($unpaid->due_at<now()->toDateTimeString()?'overdue':'unpaid'):'paid',
                'moveOutDate'=>$e?->tanggal_usulan,'moveOutReason'=>$e?->alasan,'exitRequestId'=>$e?(string)$e->id:null,'exitStatus'=>$e?->status,'exitExceptionRequested'=>(bool)($e?->pengecualian_diminta??false),'effectiveExitDate'=>$s?->tanggal_akhir_disepakati,'actualExitDate'=>$s?->tanggal_keluar_aktual,'arrearsDays'=>$s?->ambang_tunggakan_hari,
                'depositReceived'=>(int)($dep?->nominal_diterima??0),'depositRefunded'=>$ret?->status==='berhasil'?(int)$ret->nominal_kembali:0,'depositReturnAmount'=>$ret?(int)$ret->nominal_kembali:null,
                'depositDeduction'=>(int)($ret?->nominal_potongan??0),'depositDeductionReason'=>$ret?->alasan_potongan??'','depositReturnStatus'=>$ret?->status,'depositEvidenceUrl'=>($ret&&(json_decode($ret->bukti_privat??'{}',true)['path']??null))?url('/api/deposit-evidence/'.$ret->id):null];
        });
        $byBooking=$bookings->keyBy('id');$transactions=[];$invoices=[];
        foreach ($bills as $bill) {
            $b=$byBooking->get($bill->pemesanan_id);$a=$receiptRows->get($bill->id);$parts=$items->get($bill->id,collect());
            $rent=(int)($parts->firstWhere('jenis','sewa')?->nominal??0);$dep=(int)($parts->firstWhere('jenis','deposit')?->nominal??0);
            $invoices[]=['id'=>(string)$bill->id,'bookingId'=>(string)$b->id,'kind'=>$bill->jenis,'period'=>$bill->periode,'amount'=>(int)$bill->nominal,'rent'=>$rent,'deposit'=>$dep,'status'=>$bill->status,'dueAt'=>$this->iso($bill->due_at),'paidAt'=>$this->iso($bill->paid_at)];
            if (!$a) continue;
            $entries=$ledger->get($a->percobaan_id,collect());$fee=(int)$entries->where('akun','komisi')->sum('kredit')-(int)$entries->where('akun','komisi')->sum('debit');
            $payoutDebit=(int)$entries->where('akun','utang_pemilik')->filter(fn($e)=>str_starts_with((string)$e->event_key,'payout:'))->sum('debit');
            $entitlement=(int)$entries->where('akun','utang_pemilik')->sum('kredit')-((int)$entries->where('akun','utang_pemilik')->sum('debit')-$payoutDebit);
            $transactions[]=['id'=>(string)$a->id,'invoiceId'=>(string)$bill->id,'invoiceNumber'=>$a->nomor,'bookingId'=>(string)$b->id,'tenantId'=>(string)$b->penyewa_id,'ownerId'=>(string)$b->pemilik_id,'kosId'=>(string)$b->kos_id,
                'monthPeriod'=>$bill->periode.($bill->jenis==='awal'?' Tagihan awal':' Sewa bulanan'),'subtotalRent'=>$rent,'depositAmount'=>$dep,'platformFeeRate'=>$b->komisi_basis_poin/10000,'platformFee'=>$fee,
                'ownerNetPayout'=>$entitlement,'ownerNetEntitlement'=>$entitlement,'paidOut'=>(int)$payouts->where('percobaan_id',$a->percobaan_id)->where('status','berhasil')->sum('nominal'),
                'refunded'=>(int)$entries->where('akun','refund_dibayar')->sum('debit'),'totalAmount'=>(int)$bill->nominal,'paymentMethod'=>str_starts_with($attempts->get($a->percobaan_id)?->order_id??'','PKSEED')?'Data uji pembayaran':'Midtrans','status'=>$bill->status==='dipersengketakan'?'disputed':'success','paidAt'=>$this->iso($bill->paid_at),'receiptUrl'=>url('/api/receipts/'.$a->id),'attemptId'=>(string)$a->percobaan_id];
        }
        $disputes=DB::table('pengaduan')->whereIn('pemesanan_id',$bookingIds)->get()->map(function ($d) use ($byBooking,$people,$properties) {
            $b=$byBooking->get($d->pemesanan_id);$k=$properties->firstWhere('id',$b->kos_id);
            return ['id'=>(string)$d->id,'bookingId'=>(string)$d->pemesanan_id,'transactionId'=>$b->kode,'reporterId'=>(string)$d->pengaju_id,'reporterName'=>$people->get($d->pengaju_id)?->nama,'reportedUserName'=>'Pihak transaksi','kosName'=>$k?->nama,
                'createdAt'=>$this->iso(DB::table('audit_log')->where('objek','pengaduan:'.$d->id)->where('aksi','ajukan_pengaduan')->value('created_at')),'category'=>'Pengaduan transaksi','description'=>$d->keterangan,'status'=>['diproses'=>'in_review','selesai'=>'resolved','ditolak'=>'rejected'][$d->status],'adminNotes'=>$d->catatan_hasil??'','version'=>(int)$d->versi,
                'evidence'=>DB::table('bukti_pengaduan')->where('pengaduan_id',$d->id)->get(['id','jenis'])->map(fn($e)=>['id'=>(string)$e->id,'type'=>$e->jenis,'url'=>url('/api/evidence/'.$e->id)])->all(),
                'followups'=>DB::table('tindak_lanjut_pengaduan')->where('pengaduan_id',$d->id)->orderBy('created_at')->get(['pelaku_id','catatan','created_at'])->all()];
        });
        $notifications=$user?DB::table('notifikasi')->where('penerima_id',$user->id)->orderByDesc('id')->limit(100)->get()->map(function($n){$p=json_decode($n->pesan,true)??['message'=>$n->pesan];return ['id'=>(string)$n->id,'userId'=>(string)$n->penerima_id,'title'=>$p['title']??'PAPIKOS','message'=>$p['message']??$n->pesan,'link'=>$n->tautan_objek,'type'=>'booking','isRead'=>(bool)$n->read_at,'createdAt'=>$this->iso($n->sent_at)];})->all():[];
        return ['savedKosIds'=>$user?DB::table('kos_tersimpan')->where('pengguna_id',$user->id)->pluck('kos_id')->map(fn($id)=>(string)$id)->all():[], 'currentUser'=>$user?$this->user($user,true):null,'users'=>$people->map(fn($u)=>$this->user($u,(bool)$user&&($user->peran==='admin'||$user->id===$u->id||$user->peran==='pemilik'&&$bookings->contains('penyewa_id',$u->id))))->values()->all(),
            'kostList'=>$kosDtos->values()->all(),'bookings'=>$bookingDtos->all(),'transactions'=>$transactions,'invoices'=>$invoices,
            'reviews'=>$reviews->map(fn($r)=>['id'=>(string)$r->id,'bookingId'=>(string)$r->booking_id,'kosId'=>(string)$r->kos_id,'tenantId'=>(string)$r->tenant_id,'tenantName'=>$r->tenant_name,'rating'=>(int)$r->rating,'comment'=>$r->teks,'isVisible'=>$r->status==='terlihat','version'=>(int)$r->versi,'createdAt'=>null])->all(),
            'disputes'=>$disputes->all(),'notifications'=>$notifications,'payouts'=>$payouts->map(fn($p)=>['id'=>(string)$p->id,'attemptId'=>(string)$p->percobaan_id,'ownerId'=>(string)$p->pemilik_id,'amount'=>(int)$p->nominal,'status'=>$p->status,'reference'=>$p->reference,'paidAt'=>$this->iso($p->paid_at),'proofUrl'=>$p->bukti_privat?url('/api/payout-evidence/'.$p->id):null])->all(),
            'refundCases'=>$user?->peran==='admin'?$refunds->all():[],
            'settings'=>['paymentConfigured'=>app(MidtransGateway::class)->configured(),'midtransClientKey'=>config('papikos.midtrans.client_key'),'midtransProduction'=>config('papikos.midtrans.production'),
                'identityMode'=>config('papikos.identity.driver')==='testing'?'uji':'produksi','identityFixtures'=>app()->environment('local')?config('papikos.identity.fixtures'):[],
                'otpDeliveryMode'=>config('papikos.otp.driver'),'demoAccounts'=>app()->environment('local'),'commissionBps'=>config('papikos.commission_bps'),'confirmationHours'=>config('papikos.confirmation_hours'),'paymentHours'=>config('papikos.payment_hours')]];
    }
}

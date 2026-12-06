<?php
namespace App\Services;

use Illuminate\Support\Facades\{Cache,Crypt,DB};

class OutboxWorker
{
    public function __construct(private MessageDelivery $messages, private BusinessEvents $events){}
    public function run(int $limit=100):int
    {
        $lock=Cache::lock('papikos-outbox-worker',600);if(!$lock->get())return 0;$processed=0;
        try{
            foreach(DB::table('outbox')->whereNull('processed_at')->orderBy('id')->limit($limit)->get()as$job){
                if($job->jenis==='account_email'){
                    if(!Cache::add('account-mail-retry:'.$job->id,true,min(3600,60*(2**min(6,$job->attempts)))))continue;
                    try{
                        $p=json_decode(Crypt::decryptString($job->payload_json),true,flags:JSON_THROW_ON_ERROR);
                        $valid=DB::table('token_akun')->where('id',$p['token_id'])->whereNull('used_at')->where('expires_at','>',now())->exists();
                        if ($valid) {
                            if (isset($p['reset_url'])) $this->messages->resetEmail($p['email'],$p['reset_url'],$p['minutes']);
                            else $this->messages->email($p['email'],$p['subject'],$p['body']);
                        }
                        DB::table('outbox')->where('id',$job->id)->update(['processed_at'=>now(),'attempts'=>$job->attempts+1]);$processed++;
                    }catch(\Throwable $e){DB::table('outbox')->where('id',$job->id)->increment('attempts');}
                    continue;
                }
                DB::transaction(function()use($job,&$processed){
                    $row=DB::table('outbox')->where('id',$job->id)->lockForUpdate()->first();if(!$row||$row->processed_at)return;
                    $p=json_decode($row->payload_json,true,flags:JSON_THROW_ON_ERROR);$user=DB::table('pengguna')->find($p['id']);
                    if(!$user){DB::table('outbox')->where('id',$row->id)->update(['processed_at'=>now()]);return;}
                    $this->events->publishNotification($user->id,$row->event_key,$p['title'],$p['message'],$p['link']);
                    $n=DB::table('notifikasi')->where('penerima_id',$user->id)->where('event_key',$row->event_key)->firstOrFail();$channels=['email'];if(config('papikos.whatsapp.url')&&config('papikos.whatsapp.key'))$channels[]='whatsapp';
                    foreach($channels as$c)DB::table('pengiriman_notifikasi')->insertOrIgnore(['notifikasi_id'=>$n->id,'kanal'=>$c,'status'=>'menunggu','attempts'=>0]);
                    DB::table('outbox')->where('id',$row->id)->update(['processed_at'=>now(),'attempts'=>$row->attempts+1]);$processed++;
                },3);
            }
            foreach(DB::table('pengiriman_notifikasi')->whereIn('status',['menunggu','gagal'])->where('attempts','<',5)->limit($limit)->get()as$d){
                if(!Cache::add('delivery-retry:'.$d->id,true,min(3600,60*(2**$d->attempts))))continue;
                $n=DB::table('notifikasi')->find($d->notifikasi_id);$u=DB::table('pengguna')->find($n->penerima_id);$p=json_decode($n->pesan,true);
                try{if($d->kanal==='email')$this->messages->email($u->email,$p['title'],$p['message']);else$this->messages->whatsapp($u->hp,$p['message']);$status='terkirim';}catch(\Throwable$e){$status='gagal';report($e);}
                DB::table('pengiriman_notifikasi')->where('id',$d->id)->update(['status'=>$status,'attempts'=>$d->attempts+1]);
            }
        }finally{$lock->release();}return $processed;
    }
}

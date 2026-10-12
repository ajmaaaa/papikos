<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class MessageDelivery
{
    public function otp(string $phone, string $code): void
    {
        if (config('papikos.otp.driver') === 'log') {
            abort_if(app()->environment('production'), 503, 'Pengiriman OTP produksi belum tersedia.');
            Log::channel('single')->info('OTP pengujian lokal', ['tujuan' => $phone, 'kode' => $code]);
            return;
        }
        abort_unless(config('papikos.otp.url') && config('papikos.otp.key'), 503, 'Pengiriman OTP belum dikonfigurasi.');
        Http::withToken(config('papikos.otp.key'))->connectTimeout(5)->timeout(15)->post(config('papikos.otp.url'), ['phone' => $phone, 'message' => 'Kode verifikasi PAPIKOS: '.$code.'. Berlaku 5 menit.'])->throw();
    }
    public function email(string $email, string $subject, string $message): void
    {
        abort_if(app()->environment('production') && in_array(config('mail.default'), ['log', 'array']), 503, 'Pengiriman email produksi belum tersedia.');
        Mail::raw($message, fn ($m) => $m->to($email)->subject($subject));
    }
    public function whatsapp(string $phone, string $message): void
    {
        abort_unless(config('papikos.whatsapp.url') && config('papikos.whatsapp.key'), 503, 'Kanal WhatsApp belum tersedia.');
        Http::withToken(config('papikos.whatsapp.key'))->connectTimeout(5)->timeout(15)->post(config('papikos.whatsapp.url'), ['phone' => $phone, 'message' => $message])->throw();
    }
}

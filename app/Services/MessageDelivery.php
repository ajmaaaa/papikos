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
        $this->sendEmail($email, $subject, $message, ['body' => $message]);
    }

    public function emailCode(string $email, string $code, int $minutes): void
    {
        $body = 'Masukkan kode ini untuk melanjutkan di PAPIKOS.';
        $notice = "Berlaku {$minutes} menit. Jangan bagikan kode ini.";
        $this->sendEmail($email, 'Kode verifikasi PAPIKOS', "Kode Anda: {$code}. {$notice}", compact('body', 'code', 'notice'));
    }

    public function resetEmail(string $email, string $resetUrl, int $minutes): void
    {
        $body = "Tautan ini berlaku {$minutes} menit sejak permintaan dibuat.";
        $notice = 'Jika Anda tidak meminta pengaturan ulang sandi, abaikan email ini.';
        $this->sendEmail($email, 'Atur ulang sandi PAPIKOS', "{$body}\n\n{$resetUrl}\n\n{$notice}", compact('body', 'resetUrl', 'notice'));
    }

    private function sendEmail(string $email, string $subject, string $text, array $data): void
    {
        $view = 'emails.transactional';
        $data['subject'] = $subject;
        if ($key = config('papikos.email_api_key')) {
            $response = Http::withToken($key)->acceptJson()->connectTimeout(5)->timeout(10)->post('https://api.resend.com/emails', [
                'from' => config('mail.from.name').' <'.config('mail.from.address').'>',
                'to' => [$email],
                'subject' => $subject,
                'html' => view($view, $data)->render(),
                'text' => $text,
            ]);
            abort_unless($response->successful(), 503, 'Pengiriman email belum tersedia.');
            return;
        }

        abort_if(app()->environment('production') && in_array(config('mail.default'), ['log', 'array']), 503, 'Pengiriman email produksi belum tersedia.');
        Mail::send(['html' => $view, 'raw' => $text], $data, fn ($m) => $m->to($email)->subject($subject));
    }
    public function whatsapp(string $phone, string $message): void
    {
        abort_unless(config('papikos.whatsapp.url') && config('papikos.whatsapp.key'), 503, 'Kanal WhatsApp belum tersedia.');
        Http::withToken(config('papikos.whatsapp.key'))->connectTimeout(5)->timeout(15)->post(config('papikos.whatsapp.url'), ['phone' => $phone, 'message' => $message])->throw();
    }
}

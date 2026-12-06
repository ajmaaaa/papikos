<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

final class GoogleSignIn
{
    public const SIGNUP_KEY = 'google_signup';

    public static function pendingSignup(Request $request): ?array
    {
        $pending = $request->session()->get(self::SIGNUP_KEY);
        return !$request->user() && $pending && $pending['expires'] > now()->timestamp ? $pending : null;
    }

    public function configured(): bool
    {
        return filled(config('papikos.google.client_id')) && filled(config('papikos.google.client_secret'))
            && filled(config('papikos.google.redirect_uri'));
    }

    public function authorizationUrl(string $state, string $verifier): string
    {
        return 'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => config('papikos.google.client_id'), 'redirect_uri' => config('papikos.google.redirect_uri'),
            'response_type' => 'code', 'scope' => 'openid email profile', 'state' => $state, 'prompt' => 'select_account',
            'code_challenge_method' => 'S256', 'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='),
        ], '', '&', PHP_QUERY_RFC3986);
    }

    public function account(string $code, string $verifier): ?array
    {
        try {
            $token = Http::asForm()->acceptJson()->connectTimeout(5)->timeout(10)->post('https://oauth2.googleapis.com/token', [
                'code' => $code, 'client_id' => config('papikos.google.client_id'), 'client_secret' => config('papikos.google.client_secret'),
                'redirect_uri' => config('papikos.google.redirect_uri'), 'grant_type' => 'authorization_code', 'code_verifier' => $verifier,
            ]);
            if (!$token->successful() || !is_string($access = $token->json('access_token')) || $access === '') return null;
            $profile = Http::withToken($access)->acceptJson()->connectTimeout(5)->timeout(10)
                ->get('https://openidconnect.googleapis.com/v1/userinfo');
            if (!$profile->successful() || $profile->json('email_verified') !== true) return null;
            $sub = $profile->json('sub'); $email = $profile->json('email');
            if (!is_string($sub) || $sub === '' || strlen($sub) > 191 || !is_string($email) || strlen($email) > 191 || !filter_var($email, FILTER_VALIDATE_EMAIL)) return null;
            $name = $profile->json('name');
            $name = is_string($name) ? trim($name) : '';
            return ['sub' => $sub, 'email' => mb_strtolower($email), 'name' => mb_strlen($name) < 3 ? BookingProfile::FALLBACK_NAME : mb_substr($name, 0, 100)];
        } catch (\Illuminate\Http\Client\ConnectionException) {
            return null;
        }
    }
}

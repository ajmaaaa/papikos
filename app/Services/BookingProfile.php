<?php

namespace App\Services;

final class BookingProfile
{
    public const PHONE_PATTERN = '/^(?:08|62)\d{8,13}$/D';
    public const FALLBACK_NAME = 'Pengguna PAPIKOS';

    public static function complete(object $account): bool
    {
        $name = trim($account->nama);
        return mb_strlen($name) >= 3 && $name !== self::FALLBACK_NAME
            && $account->hp_verified_at !== null && preg_match(self::PHONE_PATTERN, $account->hp ?? '') === 1;
    }
}

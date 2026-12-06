<?php

namespace App\Services;

final class ListingPhoto
{
    public const NAME = '[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png)';
    private const PREFIX = '/api/media/';

    public static function url(string $key): string
    {
        return self::PREFIX.$key;
    }

    public static function ownedKey(string $url, int $owner): ?string
    {
        return preg_match('~\A'.self::PREFIX.'kos/'.$owner.'/'.self::NAME.'\z~', $url)
            ? substr($url, strlen(self::PREFIX)) : null;
    }
}

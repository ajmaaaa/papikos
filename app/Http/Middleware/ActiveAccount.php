<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ActiveAccount
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        abort_unless($user, 401, 'Silakan masuk terlebih dahulu.');
        if (!self::valid($request)) { Auth::logout(); $request->session()->invalidate(); abort(401, 'Sesi berakhir. Silakan masuk kembali.'); }
        return $next($request);
    }

    public static function valid(Request $request): bool
    {
        $user = $request->user();
        return $user && $user->status === 'aktif' && DB::table('sesi')->where('id', $request->session()->get('sesi_id'))
            ->where('pengguna_id', $user->id)->where('token_hash', hash('sha256', $request->session()->getId()))
            ->whereNull('revoked_at')->where('expires_at', '>', now())->exists();
    }
}

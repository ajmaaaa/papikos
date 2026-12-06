<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // cloudflared connects from this machine and forwards the visitor's HTTPS scheme and IP.
        $middleware->trustProxies(at: ['127.0.0.1', '::1']);
        $middleware->alias(['active' => \App\Http\Middleware\ActiveAccount::class]);
        $middleware->web(append: [\App\Http\Middleware\SecurityHeaders::class]);
        $middleware->validateCsrfTokens(except: ['api/payments/midtrans/webhook']);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn ($request) => $request->is('api/*') || $request->expectsJson());
        $exceptions->render(function (\Illuminate\Database\QueryException $e, $request) {
            if ($request->is('api/*') && ($e->errorInfo[0] ?? '') === '23000') return response()->json(['message' => 'Data bertabrakan dengan transaksi lain atau tidak memenuhi ketentuan. Muat ulang sebelum mencoba kembali.'], 422);
        });
    })->create();

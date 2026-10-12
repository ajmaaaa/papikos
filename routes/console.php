<?php
use Illuminate\Support\Facades\{Artisan,Schedule};
use App\Services\{MaintenanceService,OutboxWorker};
Artisan::command('papikos:maintenance',function(MaintenanceService $service){$result=$service->run();$this->info('Pemesanan ditutup: '.$result['expired'].'. Tagihan dibuat: '.$result['created'].'.');})->purpose('Rekonsiliasi, aktivasi masa sewa, tagihan bulanan dan pengingat');
Artisan::command('papikos:outbox {--limit=100}',function(OutboxWorker $service){$this->info('Notifikasi diproses: '.$service->run((int)$this->option('limit')));})->purpose('Proses outbox dan ulangi pengiriman kanal yang gagal');
Schedule::command('papikos:maintenance')->everyMinute()->withoutOverlapping(10);
Schedule::command('papikos:outbox')->everyMinute()->withoutOverlapping(10);
Schedule::command('papikos:backup')->dailyAt('03:00')->timezone('Asia/Jakarta')->withoutOverlapping(10);

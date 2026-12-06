<?php

use App\Jobs\ReconcilePendingPaymentsJob;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('otragh:prune-otp-challenges')->dailyAt('03:30');

// Customer club automation. Each command re-checks club_settings and is a no-op
// while the club is disabled, so scheduling them is safe for a dark release.
Schedule::command('club:birthday-offers')->dailyAt('09:00')->timezone('Asia/Tehran');
Schedule::command('club:remind-expiring-vouchers')->dailyAt('10:00')->timezone('Asia/Tehran');
Schedule::command('club:send-review-requests')->everyTenMinutes()->withoutOverlapping(15);
Schedule::command('club:expire-vouchers')->dailyAt('00:10')->timezone('Asia/Tehran');

// Disabled by default. Enable only after release readiness and Staging approval.
if (config('otragh.payment.reconciliation.enabled')) {
    Schedule::job(new ReconcilePendingPaymentsJob)
        ->everyFifteenMinutes()
        ->withoutOverlapping(30);
}

<?php

use App\Jobs\ReconcilePendingPaymentsJob;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('otragh:prune-otp-challenges')->dailyAt('03:30');

// Disabled by default. Enable only after release readiness and Staging approval.
if (config('otragh.payment.reconciliation.enabled')) {
    Schedule::job(new ReconcilePendingPaymentsJob)
        ->everyFifteenMinutes()
        ->withoutOverlapping(30);
}

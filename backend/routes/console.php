<?php

use App\Jobs\ReconcilePendingPaymentsJob;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('otragh:prune-otp-challenges')->dailyAt('03:30');

// Reconciliation is opt-in per environment. Keep disabled in Production until a separate release approval.
Schedule::job(new ReconcilePendingPaymentsJob)
    ->everyFiveMinutes()
    ->withoutOverlapping(10)
    ->name('otragh-payment-reconciliation')
    ->when(fn (): bool => (bool) config('otragh.payment.reconciliation_enabled', false));

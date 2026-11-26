<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('otragh:prune-otp-challenges')->dailyAt('03:30');\n\n// Stays disabled unless explicitly enabled in the private environment config.\nif (config('otragh.payment.reconciliation.enabled')) {\n    Schedule::job(new ReconcilePendingPaymentsJob())\n        ->everyFifteenMinutes()\n        ->withoutOverlapping();\n}

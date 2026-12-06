<?php

namespace App\Console\Commands;

use App\Enums\ClubVoucherStatus;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Services\Club\ClubSmsService;
use Illuminate\Console\Command;

final class ClubRemindExpiringVouchers extends Command
{
    protected $signature = 'club:remind-expiring-vouchers {--dry-run : Report reminders without sending SMS}';

    protected $description = 'Send one reminder SMS before issued club vouchers expire.';

    public function handle(ClubSmsService $sms): int
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled) {
            $this->info('Customer club is disabled.');

            return self::SUCCESS;
        }

        $daysBefore = max(1, (int) $settings->birthday_reminder_days_before);
        $now = now('UTC');
        $dryRun = (bool) $this->option('dry-run');
        $sent = 0;
        $skipped = 0;

        ClubVoucher::query()
            ->where('status', ClubVoucherStatus::Issued->value)
            ->whereNull('reminded_at')
            ->whereBetween('expires_at', [$now, $now->copy()->addDays($daysBefore)])
            ->with('customer')
            ->orderBy('id')
            ->chunkById(200, function ($vouchers) use ($sms, $dryRun, &$sent, &$skipped): void {
                foreach ($vouchers as $voucher) {
                    /** @var ClubVoucher $voucher */
                    $customer = $voucher->customer;
                    if ($customer === null || ! $sms->canSendMarketing($customer)) {
                        $skipped++;

                        continue;
                    }

                    if ($dryRun) {
                        $sent++;

                        continue;
                    }

                    $sms->sendMarketing(
                        $customer,
                        'یادآوری اتراق: ووچر '.$voucher->public_code.' تا '.$voucher->expires_at->timezone('Asia/Tehran')->format('Y/m/d').' اعتبار دارد. قبل از انقضا استفاده کن.',
                        null,
                        ['voucher_id' => $voucher->id, 'kind' => 'voucher_reminder'],
                    );

                    $voucher->forceFill(['reminded_at' => now('UTC')])->save();
                    $sent++;
                }
            });

        $this->info(($dryRun ? '[dry-run] ' : '')."Voucher reminders: {$sent}, skipped (no consent): {$skipped}.");

        return self::SUCCESS;
    }
}

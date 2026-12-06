<?php

namespace App\Console\Commands;

use App\Enums\ClubVoucherStatus;
use App\Models\ClubVoucher;
use Illuminate\Console\Command;

final class ClubExpireVouchers extends Command
{
    protected $signature = 'club:expire-vouchers';

    protected $description = 'Mark issued club vouchers past their expiry as expired.';

    public function handle(): int
    {
        $count = ClubVoucher::query()
            ->where('status', ClubVoucherStatus::Issued->value)
            ->where('expires_at', '<', now('UTC'))
            ->update(['status' => ClubVoucherStatus::Expired->value, 'updated_at' => now('UTC')]);

        $this->info("Expired vouchers: {$count}.");

        return self::SUCCESS;
    }
}

<?php

namespace App\Console\Commands;

use App\Enums\ClubVoucherSource;
use App\Models\ClubOffer;
use App\Models\ClubSetting;
use App\Models\Customer;
use App\Services\Club\ClubSmsService;
use App\Services\Club\ClubVoucherService;
use Illuminate\Console\Command;

final class ClubSendBirthdayOffers extends Command
{
    protected $signature = 'club:birthday-offers {--dry-run : Report what would be sent without issuing vouchers or SMS}';

    protected $description = 'Issue birthday vouchers and send consent-based SMS to customers whose birthday is today (Asia/Tehran).';

    public function handle(ClubVoucherService $vouchers, ClubSmsService $sms): int
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled || ! $settings->birthday_offer_enabled) {
            $this->info('Club birthday offers are disabled.');

            return self::SUCCESS;
        }

        $offer = ClubOffer::activeBySlug('birthday');
        if ($offer === null) {
            $this->warn('No active birthday offer is configured.');

            return self::SUCCESS;
        }

        $today = now('Asia/Tehran');
        $dryRun = (bool) $this->option('dry-run');
        $issued = 0;
        $skipped = 0;
        $texts = 0;

        Customer::query()
            ->whereNull('archived_at')
            ->whereNotNull('birth_date')
            ->orderBy('id')
            ->chunkById(200, function ($customers) use ($today, $offer, $vouchers, $sms, $dryRun, &$issued, &$skipped, &$texts): void {
                foreach ($customers as $customer) {
                    if ($customer->birth_date === null
                        || (int) $customer->birth_date->month !== (int) $today->month
                        || (int) $customer->birth_date->day !== (int) $today->day) {
                        continue;
                    }

                    $alreadyIssued = $customer->clubVouchers()
                        ->where('source', ClubVoucherSource::Birthday->value)
                        ->whereYear('created_at', $today->year)
                        ->exists();

                    if ($alreadyIssued) {
                        $skipped++;

                        continue;
                    }

                    if ($sms->canSendMarketing($customer) === false) {
                        $skipped++;

                        continue;
                    }

                    if ($dryRun) {
                        $issued++;
                        $texts++;

                        continue;
                    }

                    $voucher = $vouchers->issue(
                        $customer,
                        $offer,
                        ClubVoucherSource::Birthday,
                        'birthday_'.$today->toDateString(),
                    );

                    $issued++;
                    $sms->sendMarketing(
                        $customer,
                        'اتراق جان! تولدت مبارک 🎂 هدیه تولد تو: '.$voucher->public_code.' تا '.$voucher->expires_at->timezone('Asia/Tehran')->format('Y/m/d').'. همین حالا سفارش بده.',
                        null,
                        ['voucher_id' => $voucher->id, 'kind' => 'birthday'],
                    );
                    $texts++;
                }
            });

        $this->info(($dryRun ? '[dry-run] ' : '')."Birthday offers issued: {$issued}, skipped: {$skipped}, sms queued: {$texts}.");

        return self::SUCCESS;
    }
}

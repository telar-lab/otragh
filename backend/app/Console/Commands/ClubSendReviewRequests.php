<?php

namespace App\Console\Commands;

use App\Models\ClubReviewRequest;
use App\Models\ClubSetting;
use App\Services\Club\ClubReviewService;
use App\Services\Club\ClubSmsService;
use Illuminate\Console\Command;

final class ClubSendReviewRequests extends Command
{
    protected $signature = 'club:send-review-requests {--dry-run : Report requests without sending SMS}';

    protected $description = 'Send scheduled review request SMS after the configured delay.';

    public function handle(ClubReviewService $reviews, ClubSmsService $sms): int
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled || ! $settings->review_request_enabled) {
            $this->info('Club review requests are disabled.');

            return self::SUCCESS;
        }

        $delayMinutes = max(0, (int) $settings->review_request_delay_minutes);
        $cutoff = now('UTC')->subMinutes($delayMinutes);
        $dryRun = (bool) $this->option('dry-run');
        $sent = 0;
        $skipped = 0;

        ClubReviewRequest::query()
            ->where('status', 'scheduled')
            ->where('created_at', '<=', $cutoff)
            ->with('customer')
            ->orderBy('id')
            ->chunkById(200, function ($requests) use ($reviews, $sms, $dryRun, &$sent, &$skipped): void {
                foreach ($requests as $request) {
                    /** @var ClubReviewRequest $request */
                    $customer = $request->customer;
                    if ($customer === null || ! $sms->canSendMarketing($customer)) {
                        $skipped++;

                        continue;
                    }

                    if ($dryRun) {
                        $sent++;

                        continue;
                    }

                    $result = $sms->sendMarketing(
                        $customer,
                        'اتراق جان، سفارش تو را چطور دیدی؟ یک امتیاز بده: '.url('/r/'.$request->token),
                        null,
                        ['order_id' => $request->order_id, 'kind' => 'review_request'],
                    );

                    if ($result === null) {
                        $skipped++;

                        continue;
                    }

                    $reviews->markSent($request);
                    $sent++;
                }
            });

        $this->info(($dryRun ? '[dry-run] ' : '')."Review requests sent: {$sent}, skipped (no consent): {$skipped}.");

        return self::SUCCESS;
    }
}

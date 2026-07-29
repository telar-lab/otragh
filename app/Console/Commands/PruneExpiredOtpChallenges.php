<?php

namespace App\Console\Commands;

use App\Models\OtpChallenge;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

class PruneExpiredOtpChallenges extends Command
{
    protected $signature = 'otragh:prune-otp-challenges';

    protected $description = 'Remove OTP challenge metadata older than the configured retention window';

    public function handle(): int
    {
        $retentionDays = (int) config('otragh.otp.retention_days', 90);
        $cutoff = Carbon::now('UTC')->subDays($retentionDays);

        $deleted = OtpChallenge::query()
            ->where('created_at', '<', $cutoff)
            ->delete();

        $this->info("Pruned {$deleted} OTP challenge records.");

        return self::SUCCESS;
    }
}

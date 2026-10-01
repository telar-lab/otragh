<?php

namespace App\Console\Commands;

use App\Services\Operations\PrelaunchResetService;
use Illuminate\Console\Command;

class ResetOperationalDataCommand extends Command
{
    protected $signature = 'otragh:reset-operational-data {--dry-run : List what would be removed without deleting} {--force : Actually delete operational rows}';

    protected $description = 'Remove test/operational data before launch so invoices start at 101 and customers at 1001. Keeps admin users, store settings, and audit logs. Wipes catalog and coupons.';

    public function handle(PrelaunchResetService $reset): int
    {
        if (! $this->option('dry-run') && ! $this->option('force')) {
            $this->error('Refusing to run. Pass --dry-run to preview or --force to delete.');

            return self::FAILURE;
        }

        $preview = $reset->preview();

        foreach ($preview['deleted'] as $table => $count) {
            $this->line("{$table}: {$count}");
        }

        $this->comment('Kept: admin users, store settings, legal documents, sales channels, notification templates, retention policies, audit logs.');

        if ($this->option('dry-run')) {
            $this->info('Dry-run only. No rows deleted.');

            return self::SUCCESS;
        }

        $result = $reset->run();
        $this->info('Operational data removed. Next invoice is '.$result['next_invoice_number'].'; next auto «کد اشتراک» is '.$result['next_customer_code'].'.');

        return self::SUCCESS;
    }
}

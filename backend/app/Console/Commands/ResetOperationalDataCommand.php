<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\CouponRedemption;
use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\CustomerConsent;
use App\Models\DailyInventory;
use App\Models\IdempotencyKey;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderItemOption;
use App\Models\OrderStatusHistory;
use App\Models\OtpChallenge;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\PaymentWebhookEvent;
use App\Models\RegisterShift;
use App\Models\ReportExport;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Models\User;
use App\Models\ZReport;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Schema;

class ResetOperationalDataCommand extends Command
{
    protected $signature = 'otragh:reset-operational-data {--dry-run : List what would be removed without deleting} {--force : Actually delete operational rows}';

    protected $description = 'Remove test/operational data before launch so invoices start at 101 and customers at 1001. Keeps catalog, admin users, and store settings.';

    public function handle(): int
    {
        if (! $this->option('dry-run') && ! $this->option('force')) {
            $this->error('Refusing to run. Pass --dry-run to preview or --force to delete.');

            return self::FAILURE;
        }

        $counts = [
            'sms_messages' => SmsMessage::query()->count(),
            'sms_campaigns' => SmsCampaign::query()->count(),
            'coupon_redemptions' => CouponRedemption::query()->count(),
            'payment_attempts' => PaymentAttempt::query()->count(),
            'payments' => Payment::query()->count(),
            'payment_webhook_events' => PaymentWebhookEvent::query()->count(),
            'orders' => Order::query()->count(),
            'inventory_movements' => InventoryMovement::query()->count(),
            'daily_inventories' => DailyInventory::query()->count(),
            'register_shifts' => RegisterShift::query()->count(),
            'z_reports' => ZReport::query()->count(),
            'report_exports' => ReportExport::query()->count(),
            'customer_consents' => CustomerConsent::query()->count(),
            'customers' => Customer::query()->count(),
            'customer_users' => User::query()->where('role', UserRole::Customer->value)->count(),
            'otp_challenges' => OtpChallenge::query()->count(),
            'idempotency_keys' => IdempotencyKey::query()->count(),
            'audit_logs' => AuditLog::query()->count(),
        ];

        foreach ($counts as $table => $count) {
            $this->line("{$table}: {$count}");
        }

        $this->comment('Kept: menu/catalog, coupons (not redemptions), admin users, store settings, legal documents, sales channels.');

        if ($this->option('dry-run')) {
            $this->info('Dry-run only. No rows deleted.');

            return self::SUCCESS;
        }

        Schema::disableForeignKeyConstraints();
        try {
            SmsMessage::query()->delete();
            SmsCampaign::query()->delete();
            CouponRedemption::query()->delete();
            PaymentAttempt::query()->delete();
            Payment::query()->delete();
            PaymentWebhookEvent::query()->delete();
            OrderItemOption::query()->delete();
            OrderItem::query()->delete();
            OrderStatusHistory::query()->delete();
            Order::query()->delete();
            InventoryMovement::query()->delete();
            DailyInventory::query()->delete();
            RegisterShift::query()->delete();
            ZReport::query()->delete();
            ReportExport::query()->delete();
            CustomerConsent::query()->delete();
            CustomerAddress::query()->delete();
            Customer::query()->delete();
            User::query()->where('role', UserRole::Customer->value)->delete();
            OtpChallenge::query()->delete();
            IdempotencyKey::query()->delete();
            AuditLog::query()->delete();
        } finally {
            Schema::enableForeignKeyConstraints();
        }

        $this->info('Operational data removed. Next invoice is 101; next auto «کد اشتراک» is 1001.');

        return self::SUCCESS;
    }
}

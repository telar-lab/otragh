<?php

namespace App\Services\Operations;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\CustomerConsent;
use App\Models\DailyInventory;
use App\Models\IdempotencyKey;
use App\Models\InventoryMovement;
use App\Models\LegalDocument;
use App\Models\Media;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuItemOption;
use App\Models\MenuItemOptionValue;
use App\Models\NotificationTemplate;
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
use App\Models\RetentionPolicy;
use App\Models\SalesChannel;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Models\StoreSetting;
use App\Models\User;
use App\Models\ZReport;
use App\Services\Audit\AuditLogger;
use App\Services\Catalog\CatalogCache;
use App\Support\SequentialIdentifiers;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpKernel\Exception\HttpException;

final class PrelaunchResetService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly CatalogCache $catalogCache,
    ) {}

    /**
     * @return array{deleted: array<string, int>, retained: array<string, int>}
     */
    public function preview(): array
    {
        return [
            'deleted' => $this->deletedCounts(),
            'retained' => $this->retainedCounts(),
        ];
    }

    public function assertEnabled(): void
    {
        if (app()->environment('production')) {
            throw new HttpException(403, 'Pre-launch reset is disabled in production.');
        }
    }

    /**
     * @return array{
     *     deleted: array<string, int>,
     *     retained: array<string, int>,
     *     next_invoice_number: string,
     *     next_customer_code: string
     * }
     */
    public function run(?Authenticatable $actor = null): array
    {
        $this->assertEnabled();

        $lock = Cache::lock('prelaunch-reset', 120);
        if (! $lock->get()) {
            throw new HttpException(409, 'A pre-launch reset is already running.');
        }

        try {
            return $this->perform($actor);
        } finally {
            $lock->release();
        }
    }

    /**
     * @return array{
     *     deleted: array<string, int>,
     *     retained: array<string, int>,
     *     next_invoice_number: string,
     *     next_customer_code: string
     * }
     */
    private function perform(?Authenticatable $actor): array
    {
        $deleted = $this->deletedCounts();
        $mediaFiles = Media::query()->get(['disk', 'path']);
        $exportPaths = ReportExport::query()->whereNotNull('disk_path')->pluck('disk_path');
        $customerUserIds = User::query()->where('role', UserRole::Customer->value)->pluck('id');

        DB::transaction(function () use ($customerUserIds): void {
            Schema::disableForeignKeyConstraints();
            try {
                SmsMessage::query()->delete();
                SmsCampaign::query()->delete();
                CouponRedemption::query()->delete();
                Coupon::query()->delete();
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
                $this->deleteCustomerSessions($customerUserIds);
                User::query()->where('role', UserRole::Customer->value)->delete();
                OtpChallenge::query()->delete();
                MenuItemOptionValue::query()->delete();
                MenuItemOption::query()->delete();
                MenuItem::query()->delete();
                MenuCategory::query()->delete();
                Media::query()->delete();
                IdempotencyKey::query()->delete();
            } finally {
                Schema::enableForeignKeyConstraints();
            }
        });

        foreach ($mediaFiles as $media) {
            Storage::disk($media->disk)->delete($media->path);
        }
        foreach ($exportPaths as $path) {
            Storage::disk('local')->delete((string) $path);
        }

        $this->catalogCache->flush();

        $this->auditLogger->record(
            action: 'admin.prelaunch_reset',
            resourceType: 'operations',
            resourceId: 'prelaunch-reset',
            before: ['deleted' => $deleted],
            after: [
                'next_invoice_number' => SequentialIdentifiers::FIRST_INVOICE,
                'next_customer_code' => SequentialIdentifiers::FIRST_AUTO_CUSTOMER,
            ],
            actor: $actor,
        );

        return [
            'deleted' => $deleted,
            'retained' => $this->retainedCounts(),
            'next_invoice_number' => SequentialIdentifiers::nextInvoiceNumber(Order::query()->pluck('order_number')),
            'next_customer_code' => SequentialIdentifiers::nextAutoCustomerCode(Customer::query()->pluck('customer_code')),
        ];
    }

    /**
     * @return array<string, int>
     */
    private function deletedCounts(): array
    {
        return [
            'sms_messages' => SmsMessage::query()->count(),
            'sms_campaigns' => SmsCampaign::query()->count(),
            'coupon_redemptions' => CouponRedemption::query()->count(),
            'coupons' => Coupon::query()->count(),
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
            'customer_addresses' => CustomerAddress::query()->count(),
            'customers' => Customer::query()->count(),
            'customer_users' => User::query()->where('role', UserRole::Customer->value)->count(),
            'otp_challenges' => OtpChallenge::query()->count(),
            'menu_item_option_values' => MenuItemOptionValue::query()->count(),
            'menu_item_options' => MenuItemOption::query()->count(),
            'menu_items' => MenuItem::query()->count(),
            'menu_categories' => MenuCategory::query()->count(),
            'media' => Media::query()->count(),
            'idempotency_keys' => IdempotencyKey::query()->count(),
        ];
    }

    /**
     * @return array<string, int>
     */
    private function retainedCounts(): array
    {
        return [
            'admin_users' => User::query()->where('role', UserRole::Admin->value)->count(),
            'store_settings' => StoreSetting::query()->count(),
            'legal_documents' => LegalDocument::query()->count(),
            'sales_channels' => SalesChannel::query()->count(),
            'notification_templates' => NotificationTemplate::query()->count(),
            'retention_policies' => RetentionPolicy::query()->count(),
            'audit_logs' => AuditLog::query()->count(),
        ];
    }

    /**
     * @param  Collection<int, int|string>  $customerUserIds
     */
    private function deleteCustomerSessions($customerUserIds): void
    {
        $ids = $customerUserIds->all();
        if ($ids === []) {
            return;
        }

        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->whereIn('user_id', $ids)->delete();
        }

        if (Schema::hasTable('personal_access_tokens')) {
            DB::table('personal_access_tokens')
                ->where('tokenable_type', User::class)
                ->whereIn('tokenable_id', $ids)
                ->delete();
        }
    }
}

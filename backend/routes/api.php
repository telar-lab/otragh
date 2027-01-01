<?php

use App\Http\Controllers\Api\Debug\TempDebugController;
use App\Http\Controllers\Api\V1\Admin\AccountController as AdminAccountController;
use App\Http\Controllers\Api\V1\Admin\AdminClubController;
use App\Http\Controllers\Api\V1\Admin\BusinessCapabilityController;
use App\Http\Controllers\Api\V1\Admin\AuditLogController as AdminAuditLogController;
use App\Http\Controllers\Api\V1\Admin\ConsentController as AdminConsentController;
use App\Http\Controllers\Api\V1\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\V1\Admin\CustomerController as AdminCustomerController;
use App\Http\Controllers\Api\V1\Admin\CustomerReceiptController as AdminCustomerReceiptController;
use App\Http\Controllers\Api\V1\Admin\CustomerStatementController as AdminCustomerStatementController;
use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\DiscountCodeController as AdminDiscountCodeController;
use App\Http\Controllers\Api\V1\Admin\InventoryController as AdminInventoryController;
use App\Http\Controllers\Api\V1\Admin\LegalDocumentController as AdminLegalDocumentController;
use App\Http\Controllers\Api\V1\Admin\MediaController as AdminMediaController;
use App\Http\Controllers\Api\V1\Admin\MenuCategoryController as AdminMenuCategoryController;
use App\Http\Controllers\Api\V1\Admin\MenuItemController as AdminMenuItemController;
use App\Http\Controllers\Api\V1\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\V1\Admin\OrderRefundController as AdminOrderRefundController;
use App\Http\Controllers\Api\V1\Admin\PrelaunchResetController as AdminPrelaunchResetController;
use App\Http\Controllers\Api\V1\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Api\V1\Admin\RetentionPolicyController as AdminRetentionPolicyController;
use App\Http\Controllers\Api\V1\Admin\ShiftController as AdminShiftController;
use App\Http\Controllers\Api\V1\Admin\SmsCampaignController as AdminSmsCampaignController;
use App\Http\Controllers\Api\V1\Admin\SnappFoodDiscountController as AdminSnappFoodDiscountController;
use App\Http\Controllers\Api\V1\Admin\StoreSettingController as AdminStoreSettingController;
use App\Http\Controllers\Api\V1\Auth\AdminLoginController;
use App\Http\Controllers\Api\V1\Auth\AdminPasswordOtpController;
use App\Http\Controllers\Api\V1\Auth\CustomerOtpController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Api\V1\ClubPublicController;
use App\Http\Controllers\Api\V1\CouponController;
use App\Http\Controllers\Api\V1\Customer\CustomerAddressController;
use App\Http\Controllers\Api\V1\Customer\CustomerProfileController;
use App\Http\Controllers\Api\V1\Customer\PaymentController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\LegalDocumentController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Api\V1\MenuCategoryController;
use App\Http\Controllers\Api\V1\MenuItemController;
use App\Http\Controllers\Api\V1\MetaController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\Payments\CardToCardPaymentController;
use App\Http\Controllers\Api\V1\Payments\FakePaymentCallbackController;
use App\Http\Controllers\Api\V1\Payments\PaymentLinkController;
use App\Http\Controllers\Api\V1\Payments\PaymentWebhookController;
use App\Http\Controllers\Api\V1\Payments\ZibalCallbackController;
use App\Http\Controllers\Api\V1\SmsIrWebhookController;
use App\Http\Controllers\Api\V1\StorefrontController;
use App\Http\Controllers\Api\V1\StoreStatusController;
use App\Http\Middleware\RefreshAdminRememberCookie;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/meta', MetaController::class);

    // Non-production diagnostic API, token-gated. See docs/deployment/CPANEL_BACKEND.md; removed in Phase 5 cleanup.
    Route::prefix('_debug')->group(function (): void {
        Route::get('/logs', [TempDebugController::class, 'logs']);
        Route::get('/sessions', [TempDebugController::class, 'sessions']);
        Route::get('/session-trace', [TempDebugController::class, 'sessionTrace']);
        Route::get('/sms-messages', [TempDebugController::class, 'smsMessages']);
        Route::get('/sms-config', [TempDebugController::class, 'smsConfig']);
        Route::get('/sms-delivery', [TempDebugController::class, 'smsDelivery']);
        Route::get('/otp-test/{challengeId}', [TempDebugController::class, 'otpTest']);
    });

    Route::prefix('auth')->group(function (): void {
        Route::post('/admin/login', AdminLoginController::class)->middleware('throttle:login');
        Route::post('/logout', LogoutController::class)->middleware('auth:sanctum');
        Route::post('/customer/otp/request', [CustomerOtpController::class, 'request'])->middleware('throttle:otp');
        Route::post('/customer/otp/verify', [CustomerOtpController::class, 'verify'])->middleware('throttle:otp');
        Route::post('/admin/password/otp/request', [AdminPasswordOtpController::class, 'request'])->middleware('throttle:otp');
        Route::post('/admin/password/reset', [AdminPasswordOtpController::class, 'reset'])->middleware('throttle:otp');
    });

    Route::get('/storefront', StorefrontController::class);
    Route::get('/store/status', StoreStatusController::class);
    Route::get('/menu/categories', [MenuCategoryController::class, 'index']);
    Route::get('/menu/items', [MenuItemController::class, 'index']);
    Route::get('/menu/items/{item}', [MenuItemController::class, 'show']);
    Route::get('/legal/documents/{type}/current', [LegalDocumentController::class, 'current']);
    Route::post('/coupons/validate', [CouponController::class, 'validate']);

    Route::prefix('club')->group(function (): void {
        Route::get('/config', [ClubPublicController::class, 'config']);
        Route::get('/qr/{token}', [ClubPublicController::class, 'qr'])->middleware('throttle:60,1');
        Route::get('/reviews/{token}', [ClubPublicController::class, 'review'])->middleware('throttle:60,1');
        Route::post('/reviews/{token}', [ClubPublicController::class, 'submitReview'])->middleware('throttle:20,1');
        Route::post('/reviews/{token}/google-redirect', [ClubPublicController::class, 'reviewGoogleRedirect'])->middleware('throttle:20,1');
        Route::post('/menu-assistant', [ClubPublicController::class, 'menuAssistant'])->middleware('throttle:20,1');
    });

    Route::get('/payments/zibal/callback', ZibalCallbackController::class);
    if (app()->environment(['local', 'testing'])) {
        Route::get('/payments/fake/callback', FakePaymentCallbackController::class);
    }
    Route::get('/payment-links/{token}', [PaymentLinkController::class, 'showPublic'])->middleware('throttle:60,1');
    Route::post('/payment-links/{token}/payments', [PaymentLinkController::class, 'startPublic'])->middleware('throttle:payment-link-start');
    Route::post('/payment-links/{token}/card-to-card', [CardToCardPaymentController::class, 'submitPublic'])->middleware('throttle:5,1');
    Route::get('/payment-links/{token}/status', [PaymentLinkController::class, 'statusPublic'])->middleware('throttle:60,1');
    Route::post('/webhooks/payments/{provider}', PaymentWebhookController::class);
    Route::post('/webhooks/sms/smsir', SmsIrWebhookController::class);

    Route::middleware(['auth:sanctum', RefreshAdminRememberCookie::class])->group(function (): void {
        Route::get('/me', [MeController::class, 'show']);
        Route::patch('/me', [MeController::class, 'update']);

        Route::middleware('role:customer')->group(function (): void {
            Route::prefix('customer')->group(function (): void {
                Route::get('/profile', [CustomerProfileController::class, 'show']);
                Route::patch('/profile', [CustomerProfileController::class, 'update']);
                Route::get('/addresses', [CustomerAddressController::class, 'index']);
                Route::post('/addresses', [CustomerAddressController::class, 'store']);
                Route::get('/addresses/{address}', [CustomerAddressController::class, 'show']);
                Route::patch('/addresses/{address}', [CustomerAddressController::class, 'update']);
                Route::delete('/addresses/{address}', [CustomerAddressController::class, 'destroy']);
            });

            Route::post('/club/enroll', [ClubPublicController::class, 'enroll'])->middleware('throttle:20,1');
            Route::get('/club/me', [ClubPublicController::class, 'me']);
            Route::post('/club/me/consent', [ClubPublicController::class, 'consent']);
            Route::post('/club/me/birth-date', [ClubPublicController::class, 'birthDate']);

            Route::post('/checkout/quote', [CheckoutController::class, 'quote']);
            Route::post('/orders', [OrderController::class, 'store']);
            Route::get('/orders', [OrderController::class, 'index']);
            Route::get('/orders/{order}', [OrderController::class, 'show']);
            Route::get('/orders/{order}/payment-status', [OrderController::class, 'paymentStatus']);
            Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);
            Route::put('/orders/{order}/feedback', [OrderController::class, 'feedback']);
            Route::get('/orders/{order}/status', [OrderController::class, 'status']);
            Route::post('/orders/{order}/payments', [PaymentController::class, 'start']);
            Route::get('/payments/{payment}', [PaymentController::class, 'show']);
        });

        Route::middleware('role:admin')->prefix('admin')->group(function (): void {
            Route::get('/capabilities', BusinessCapabilityController::class)->middleware('business.membership');
            Route::get('/menu/categories', [AdminMenuCategoryController::class, 'index']);
            Route::post('/menu/categories', [AdminMenuCategoryController::class, 'store']);
            Route::patch('/menu/categories/{category}', [AdminMenuCategoryController::class, 'update']);
            Route::delete('/menu/categories/{category}', [AdminMenuCategoryController::class, 'destroy']);

            Route::get('/menu/items', [AdminMenuItemController::class, 'index']);
            Route::post('/menu/items', [AdminMenuItemController::class, 'store']);
            Route::get('/menu/items/{item}', [AdminMenuItemController::class, 'show']);
            Route::patch('/menu/items/{item}', [AdminMenuItemController::class, 'update']);
            Route::delete('/menu/items/{item}', [AdminMenuItemController::class, 'destroy']);

            Route::post('/media', [AdminMediaController::class, 'store']);
            Route::delete('/media/{media}', [AdminMediaController::class, 'destroy']);

            Route::get('/inventory/movements', [AdminInventoryController::class, 'movements']);
            Route::get('/inventory', [AdminInventoryController::class, 'index']);
            Route::put('/inventory/{date}/{item}', [AdminInventoryController::class, 'update']);
            Route::post('/inventory/{date}/{item}/adjustments', [AdminInventoryController::class, 'adjust']);

            Route::get('/settings', [AdminStoreSettingController::class, 'show']);
            Route::patch('/settings', [AdminStoreSettingController::class, 'update']);

            Route::prefix('club')->group(function (): void {
                Route::get('/settings', [AdminClubController::class, 'settings']);
                Route::patch('/settings', [AdminClubController::class, 'updateSettings']);
                Route::get('/offers', [AdminClubController::class, 'offers']);
                Route::patch('/offers/{offer}', [AdminClubController::class, 'updateOffer']);
                Route::get('/qr-codes', [AdminClubController::class, 'qrCodes']);
                Route::post('/qr-codes', [AdminClubController::class, 'storeQrCode']);
                Route::patch('/qr-codes/{qrCode}', [AdminClubController::class, 'updateQrCode']);
                Route::get('/vouchers', [AdminClubController::class, 'vouchers']);
                Route::post('/vouchers/{voucher}/revoke', [AdminClubController::class, 'revokeVoucher']);
                Route::get('/referrals', [AdminClubController::class, 'referrals']);
                Route::post('/referrals/{referral}/qualify', [AdminClubController::class, 'qualifyReferral']);
                Route::post('/referrals/{referral}/reject', [AdminClubController::class, 'rejectReferral']);
                Route::get('/review-requests', [AdminClubController::class, 'reviewRequests']);
                Route::get('/stats', [AdminClubController::class, 'stats']);
            });
            Route::post('/operations/prelaunch-reset', [AdminPrelaunchResetController::class, 'store']);

            Route::get('/coupons', [AdminCouponController::class, 'index']);
            Route::post('/coupons', [AdminCouponController::class, 'store']);
            Route::post('/coupons/validate', [AdminCouponController::class, 'validateForPos']);
            Route::get('/coupons/{coupon}', [AdminCouponController::class, 'show']);
            Route::patch('/coupons/{coupon}', [AdminCouponController::class, 'update']);
            Route::delete('/coupons/{coupon}', [AdminCouponController::class, 'destroy']);

            Route::get('/legal/documents', [AdminLegalDocumentController::class, 'index']);
            Route::post('/legal/documents', [AdminLegalDocumentController::class, 'store']);
            Route::patch('/legal/documents/{document}', [AdminLegalDocumentController::class, 'update']);
            Route::post('/legal/documents/{document}/publish', [AdminLegalDocumentController::class, 'publish']);
            Route::middleware('business.permission:marketing.consent.view')->get('/consents', [AdminConsentController::class, 'index']);

            Route::middleware('business.permission:customers.pos_lookup.view')->get('/customers/pos-lookup', [AdminCustomerController::class, 'posLookup']);
            Route::middleware('business.permission:customers.support.view')->get('/customers/{customerId}/support', [AdminCustomerController::class, 'support'])->whereNumber('customerId');
            Route::middleware('business.permission:marketing.consent.view')->get('/customers/{customerId}/marketing-consent', [AdminCustomerController::class, 'marketingConsent'])->whereNumber('customerId');
            Route::get('/customers', [AdminCustomerController::class, 'index']);
            Route::post('/customers', [AdminCustomerController::class, 'store']);
            Route::get('/customers/{customer}', [AdminCustomerController::class, 'show']);
            Route::patch('/customers/{customer}', [AdminCustomerController::class, 'update']);
            Route::delete('/customers/{customer}', [AdminCustomerController::class, 'destroy']);
            Route::post('/customers/{customer}/merge', [AdminCustomerController::class, 'merge']);
            Route::get('/customers/{customer}/orders', [AdminCustomerController::class, 'orders']);
            Route::get('/customers/{customer}/receipts', [AdminCustomerReceiptController::class, 'index']);
            Route::post('/customers/{customer}/receipts', [AdminCustomerReceiptController::class, 'store']);
            Route::post('/customers/{customer}/receipts/{receipt}/reverse', [AdminCustomerReceiptController::class, 'reverse']);
            Route::get('/customers/{customer}/legacy-unreconciled', [AdminCustomerReceiptController::class, 'legacyUnreconciled']);
            Route::get('/customers/{customer}/statement', [AdminCustomerStatementController::class, 'show']);
            Route::get('/customers/{customer}/snappfood-discount', [AdminSnappFoodDiscountController::class, 'customerActive']);
            Route::get('/snappfood-discounts', [AdminSnappFoodDiscountController::class, 'index']);
            Route::get('/discount-codes', [AdminDiscountCodeController::class, 'index']);
            Route::get('/discount-codes/templates', [AdminDiscountCodeController::class, 'templates']);
            Route::post('/discount-codes/templates', [AdminDiscountCodeController::class, 'storeTemplate']);
            Route::patch('/discount-codes/templates/{template}', [AdminDiscountCodeController::class, 'updateTemplate']);
            Route::delete('/discount-codes/templates/{template}', [AdminDiscountCodeController::class, 'destroyTemplate']);
            Route::post('/discount-codes/campaign-preview', [AdminDiscountCodeController::class, 'preview']);
            Route::post('/discount-codes/campaigns', [AdminDiscountCodeController::class, 'launch']);

            Route::get('/sms/campaigns', [AdminSmsCampaignController::class, 'index']);
            Route::post('/sms/campaigns', [AdminSmsCampaignController::class, 'store']);
            Route::get('/sms/campaigns/{campaign}', [AdminSmsCampaignController::class, 'show']);
            Route::post('/sms/campaigns/{campaign}/cancel', [AdminSmsCampaignController::class, 'cancel']);
            Route::get('/sms/messages', [AdminSmsCampaignController::class, 'messages']);

            Route::get('/dashboard', [AdminDashboardController::class, 'show']);
            Route::get('/reports/sales', [AdminReportController::class, 'sales']);
            Route::get('/reports/items', [AdminReportController::class, 'items']);
            Route::get('/reports/customers', [AdminReportController::class, 'customers']);
            Route::post('/reports/exports', [AdminReportController::class, 'export']);
            Route::get('/reports/exports/{export}', [AdminReportController::class, 'exportStatus']);

            Route::get('/shifts', [AdminShiftController::class, 'index']);
            Route::post('/shifts', [AdminShiftController::class, 'store']);
            Route::post('/shifts/{shift}/close', [AdminShiftController::class, 'close']);
            Route::get('/shifts/{shift}/z-report', [AdminShiftController::class, 'zReport']);

            Route::get('/audit-logs', [AdminAuditLogController::class, 'index']);
            Route::patch('/account', [AdminAccountController::class, 'update']);
            Route::post('/account/revoke-other-sessions', [AdminAccountController::class, 'revokeOtherSessions']);
            Route::get('/retention-policy', [AdminRetentionPolicyController::class, 'show']);
            Route::patch('/retention-policy', [AdminRetentionPolicyController::class, 'update']);

            Route::middleware('business.permission:orders.support.view')->get('/orders/support', [AdminOrderController::class, 'support']);
            Route::middleware('business.permission:orders.fulfilment.view')->get('/orders/fulfilment', [AdminOrderController::class, 'fulfilment']);
            Route::post('/orders', [AdminOrderController::class, 'store']);
            Route::get('/orders/summary', [AdminOrderController::class, 'summary']);
            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
            Route::patch('/orders/{order}', [AdminOrderController::class, 'update']);
            Route::post('/orders/{order}/transitions', [AdminOrderController::class, 'transitions']);
            Route::post('/orders/{order}/void', [AdminOrderController::class, 'void']);
            Route::get('/orders/{order}/refunds', [AdminOrderRefundController::class, 'index']);
            Route::post('/orders/{order}/refunds', [AdminOrderRefundController::class, 'store']);
            Route::get('/orders/{order}/invoice', [AdminOrderController::class, 'invoice']);
            Route::post('/orders/{order}/invoice-sms', [AdminOrderController::class, 'sendInvoiceSms']);
            Route::post('/orders/{order}/snappfood-discount-sms', [AdminOrderController::class, 'sendSnappFoodDiscountSms']);
            Route::get('/orders/{order}/payment-links', [PaymentLinkController::class, 'index']);
            Route::post('/card-to-card-submissions/{submission}/review', [CardToCardPaymentController::class, 'review']);
            Route::get('/card-to-card-submissions/{submission}/receipt', [CardToCardPaymentController::class, 'receipt']);
            Route::post('/orders/{order}/payment-links', [PaymentLinkController::class, 'store']);
            Route::post('/payment-links/{paymentLink}/disable', [PaymentLinkController::class, 'disable']);
            Route::post('/payment-links/{paymentLink}/resend', [PaymentLinkController::class, 'resend']);
        });
    });

    Route::get('/health/ready', [HealthController::class, 'ready'])
        ->middleware('monitoring');
});

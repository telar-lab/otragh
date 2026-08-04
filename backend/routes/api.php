<?php

use App\Http\Controllers\Api\Debug\TempDebugController;
use App\Http\Controllers\Api\V1\Admin\ConsentController as AdminConsentController;
use App\Http\Controllers\Api\V1\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\V1\Admin\InventoryController as AdminInventoryController;
use App\Http\Controllers\Api\V1\Admin\LegalDocumentController as AdminLegalDocumentController;
use App\Http\Controllers\Api\V1\Admin\MediaController as AdminMediaController;
use App\Http\Controllers\Api\V1\Admin\MenuCategoryController as AdminMenuCategoryController;
use App\Http\Controllers\Api\V1\Admin\MenuItemController as AdminMenuItemController;
use App\Http\Controllers\Api\V1\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\V1\Admin\StoreSettingController as AdminStoreSettingController;
use App\Http\Controllers\Api\V1\Auth\AdminLoginController;
use App\Http\Controllers\Api\V1\Auth\AdminPasswordOtpController;
use App\Http\Controllers\Api\V1\Auth\CustomerOtpController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Api\V1\CouponController;
use App\Http\Controllers\Api\V1\Customer\CustomerAddressController;
use App\Http\Controllers\Api\V1\Customer\CustomerProfileController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\LegalDocumentController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Api\V1\MenuCategoryController;
use App\Http\Controllers\Api\V1\MenuItemController;
use App\Http\Controllers\Api\V1\MetaController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\StorefrontController;
use App\Http\Controllers\Api\V1\StoreStatusController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/meta', MetaController::class);

    // Non-production diagnostic API, token-gated. See docs/deployment/CPANEL_BACKEND.md; removed in Phase 5 cleanup.
    Route::prefix('_debug')->group(function (): void {
        Route::get('/logs', [TempDebugController::class, 'logs']);
        Route::get('/sessions', [TempDebugController::class, 'sessions']);
        Route::get('/session-trace', [TempDebugController::class, 'sessionTrace']);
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

    Route::middleware(['auth:sanctum'])->group(function (): void {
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

            Route::post('/checkout/quote', [CheckoutController::class, 'quote']);
            Route::post('/orders', [OrderController::class, 'store']);
            Route::get('/orders', [OrderController::class, 'index']);
            Route::get('/orders/{order}', [OrderController::class, 'show']);
            Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);
            Route::put('/orders/{order}/feedback', [OrderController::class, 'feedback']);
            Route::get('/orders/{order}/status', [OrderController::class, 'status']);
        });

        Route::middleware('role:admin')->prefix('admin')->group(function (): void {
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

            Route::get('/coupons', [AdminCouponController::class, 'index']);
            Route::post('/coupons', [AdminCouponController::class, 'store']);
            Route::get('/coupons/{coupon}', [AdminCouponController::class, 'show']);
            Route::patch('/coupons/{coupon}', [AdminCouponController::class, 'update']);
            Route::delete('/coupons/{coupon}', [AdminCouponController::class, 'destroy']);

            Route::get('/legal/documents', [AdminLegalDocumentController::class, 'index']);
            Route::post('/legal/documents', [AdminLegalDocumentController::class, 'store']);
            Route::patch('/legal/documents/{document}', [AdminLegalDocumentController::class, 'update']);
            Route::post('/legal/documents/{document}/publish', [AdminLegalDocumentController::class, 'publish']);
            Route::get('/consents', [AdminConsentController::class, 'index']);

            Route::post('/orders', [AdminOrderController::class, 'store']);
            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
            Route::post('/orders/{order}/transitions', [AdminOrderController::class, 'transitions']);
            Route::post('/orders/{order}/void', [AdminOrderController::class, 'void']);
            Route::get('/orders/{order}/invoice', [AdminOrderController::class, 'invoice']);
        });
    });

    Route::get('/health/ready', [HealthController::class, 'ready'])
        ->middleware('monitoring');
});

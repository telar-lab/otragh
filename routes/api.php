<?php

use App\Http\Controllers\Api\V1\Auth\AdminLoginController;
use App\Http\Controllers\Api\V1\Auth\AdminPasswordOtpController;
use App\Http\Controllers\Api\V1\Auth\CustomerOtpController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Api\V1\MetaController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/meta', MetaController::class);

    Route::prefix('auth')->group(function (): void {
        Route::post('/admin/login', AdminLoginController::class)->middleware('throttle:login');
        Route::post('/logout', LogoutController::class)->middleware('auth:sanctum');
        Route::post('/customer/otp/request', [CustomerOtpController::class, 'request'])->middleware('throttle:otp');
        Route::post('/customer/otp/verify', [CustomerOtpController::class, 'verify'])->middleware('throttle:otp');
        Route::post('/admin/password/otp/request', [AdminPasswordOtpController::class, 'request'])->middleware('throttle:otp');
        Route::post('/admin/password/reset', [AdminPasswordOtpController::class, 'reset'])->middleware('throttle:otp');
    });

    Route::middleware(['auth:sanctum'])->group(function (): void {
        Route::get('/me', [MeController::class, 'show']);
        Route::patch('/me', [MeController::class, 'update']);
    });

    Route::get('/health/ready', [HealthController::class, 'ready'])
        ->middleware('monitoring');
});

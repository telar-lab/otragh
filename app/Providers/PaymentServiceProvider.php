<?php

namespace App\Providers;

use App\Services\Payment\FakePaymentProvider;
use App\Services\Payment\PaymentProvider;
use App\Services\Payment\ZibalPaymentProvider;
use Illuminate\Support\ServiceProvider;

class PaymentServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(PaymentProvider::class, function (): PaymentProvider {
            return match (config('otragh.payment.driver')) {
                'zibal' => new ZibalPaymentProvider(
                    merchantId: (string) config('services.zibal.merchant_id'),
                ),
                default => new FakePaymentProvider,
            };
        });
    }
}

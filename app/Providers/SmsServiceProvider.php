<?php

namespace App\Providers;

use App\Services\Sms\FakeSmsProvider;
use App\Services\Sms\SmsIrProvider;
use App\Services\Sms\SmsProvider;
use Illuminate\Support\ServiceProvider;

class SmsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(SmsProvider::class, function (): SmsProvider {
            return match (config('otragh.sms.driver')) {
                'smsir' => new SmsIrProvider(
                    apiKey: config('services.smsir.api_key'),
                    templateId: config('services.smsir.template_id'),
                ),
                default => new FakeSmsProvider,
            };
        });
    }
}

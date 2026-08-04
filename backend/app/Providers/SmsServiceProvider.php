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
                    otpParamName: (string) config('services.smsir.otp_param_name', 'CODE'),
                    lineNumber: config('services.smsir.line_number'),
                ),
                default => new FakeSmsProvider,
            };
        });
    }
}

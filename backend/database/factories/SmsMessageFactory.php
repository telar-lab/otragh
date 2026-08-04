<?php

namespace Database\Factories;

use App\Enums\SmsMessageStatus;
use App\Models\SmsMessage;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<SmsMessage> */
class SmsMessageFactory extends Factory
{
    protected $model = SmsMessage::class;

    public function definition(): array
    {
        return [
            'sms_campaign_id' => null,
            'customer_id' => null,
            'normalized_phone' => '09'.fake()->numerify('#########'),
            'body' => fake()->sentence(8),
            'status' => SmsMessageStatus::Pending,
            'provider_message_id' => null,
            'cost' => null,
            'failure_reason' => null,
            'sent_at' => null,
            'delivered_at' => null,
        ];
    }
}

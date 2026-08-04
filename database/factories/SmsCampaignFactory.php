<?php

namespace Database\Factories;

use App\Enums\SmsCampaignSegment;
use App\Enums\SmsCampaignStatus;
use App\Models\SmsCampaign;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<SmsCampaign> */
class SmsCampaignFactory extends Factory
{
    protected $model = SmsCampaign::class;

    public function definition(): array
    {
        return [
            'title' => fake()->sentence(3),
            'message' => fake()->sentence(10),
            'smsir_template_id' => null,
            'segment' => SmsCampaignSegment::All,
            'status' => SmsCampaignStatus::Draft,
            'scheduled_at' => null,
            'dry_run' => false,
            'estimated_recipients' => 0,
            'estimated_cost' => null,
            'sent_count' => 0,
            'failed_count' => 0,
            'created_by_user_id' => null,
            'version' => 1,
        ];
    }
}

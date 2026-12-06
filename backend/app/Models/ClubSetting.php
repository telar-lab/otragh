<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property bool $is_enabled
 * @property bool $welcome_offer_enabled
 * @property bool $birthday_offer_enabled
 * @property int $birthday_reminder_days_before
 * @property bool $referral_enabled
 * @property int $referral_max_per_customer
 * @property string $referral_qualify_on
 * @property bool $review_request_enabled
 * @property int $review_request_delay_minutes
 * @property string|null $google_review_url
 * @property int $google_min_stars_for_redirect
 * @property bool $menu_assistant_enabled
 * @property string $menu_assistant_mode
 * @property int $version
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubSetting extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'is_enabled',
        'welcome_offer_enabled',
        'birthday_offer_enabled',
        'birthday_reminder_days_before',
        'referral_enabled',
        'referral_max_per_customer',
        'referral_qualify_on',
        'review_request_enabled',
        'review_request_delay_minutes',
        'google_review_url',
        'google_min_stars_for_redirect',
        'menu_assistant_enabled',
        'menu_assistant_mode',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'welcome_offer_enabled' => 'boolean',
            'birthday_offer_enabled' => 'boolean',
            'birthday_reminder_days_before' => 'integer',
            'referral_enabled' => 'boolean',
            'referral_max_per_customer' => 'integer',
            'review_request_enabled' => 'boolean',
            'review_request_delay_minutes' => 'integer',
            'google_min_stars_for_redirect' => 'integer',
            'menu_assistant_enabled' => 'boolean',
            'version' => 'integer',
        ];
    }

    /**
     * Singleton accessor. The club ships disabled so a release can go out dark.
     */
    public static function current(): self
    {
        /** @var self $settings */
        $settings = self::query()->firstOrCreate([], self::defaults());

        return $settings;
    }

    /**
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        return [
            'is_enabled' => false,
            'welcome_offer_enabled' => true,
            'birthday_offer_enabled' => true,
            'birthday_reminder_days_before' => 2,
            'referral_enabled' => true,
            'referral_max_per_customer' => 20,
            'referral_qualify_on' => 'completed',
            'review_request_enabled' => true,
            'review_request_delay_minutes' => 60,
            'google_review_url' => null,
            'google_min_stars_for_redirect' => 4,
            'menu_assistant_enabled' => true,
            'menu_assistant_mode' => 'rules',
            'version' => 1,
        ];
    }

    public static function clubIsEnabled(): bool
    {
        return self::current()->is_enabled;
    }
}

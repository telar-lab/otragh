<?php

namespace App\Services\Retention;

use App\Models\RetentionPolicy;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Validation\ValidationException;

final class RetentionService
{
    public const FLOORS = [
        'orders_years' => 10,
        'payments_years' => 10,
        'audit_logs_years' => 10,
        'sms_messages_years' => 2,
        'otp_days' => 90,
    ];

    public function __construct(private readonly AuditLogger $auditLogger) {}

    public function current(): RetentionPolicy
    {
        $policy = RetentionPolicy::query()->first();
        if ($policy !== null) {
            return $policy;
        }

        return RetentionPolicy::query()->create([
            ...self::FLOORS,
            'legal_hold' => false,
            'version' => 1,
        ]);
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function update(array $input, User $actor): RetentionPolicy
    {
        $policy = $this->current();
        $policy->assertVersion($input['version'] ?? null);

        if (empty($input['confirm'])) {
            throw ValidationException::withMessages([
                'confirm' => ['Explicit confirmation is required to change retention policy.'],
            ]);
        }

        foreach (self::FLOORS as $field => $floor) {
            if (array_key_exists($field, $input) && (int) $input[$field] < $floor) {
                throw ValidationException::withMessages([
                    $field => ["Cannot weaken {$field} below mandatory floor of {$floor}."],
                ]);
            }
        }

        $before = $policy->only([...array_keys(self::FLOORS), 'legal_hold', 'version']);

        foreach (array_keys(self::FLOORS) as $field) {
            if (array_key_exists($field, $input)) {
                $policy->{$field} = (int) $input[$field];
            }
        }

        if (array_key_exists('legal_hold', $input)) {
            $policy->legal_hold = (bool) $input['legal_hold'];
        }

        $policy->bumpVersion();
        $policy->save();

        $this->auditLogger->record(
            action: 'retention_policy.updated',
            resourceType: 'retention_policy',
            resourceId: (string) $policy->id,
            before: $before,
            after: $policy->only([...array_keys(self::FLOORS), 'legal_hold', 'version']),
            actor: $actor,
        );

        return $policy->fresh();
    }
}

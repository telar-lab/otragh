<?php

namespace App\Services\Customer;

use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\DB;

final class CustomerAddressService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function create(Customer $customer, array $input, User $actor): CustomerAddress
    {
        return DB::transaction(function () use ($customer, $input, $actor): CustomerAddress {
            $makeDefault = (bool) ($input['is_default'] ?? false)
                || ! $customer->addresses()->exists();

            if ($makeDefault) {
                $customer->addresses()->update(['is_default' => false]);
            }

            $address = $customer->addresses()->create([
                'label' => $input['label'],
                'recipient_name' => $input['recipient_name'],
                'recipient_phone' => PhoneNormalizer::normalize($input['recipient_phone']) ?? $input['recipient_phone'],
                'address_line' => $input['address_line'],
                'postal_code' => $input['postal_code'] ?? null,
                'latitude' => $input['latitude'] ?? null,
                'longitude' => $input['longitude'] ?? null,
                'is_default' => $makeDefault,
            ]);

            $this->auditLogger->record(
                action: 'customer.address.create',
                resourceType: 'customer_address',
                resourceId: (string) $address->id,
                after: ['customer_id' => $customer->id, 'is_default' => $address->is_default],
                actor: $actor,
            );

            return $address;
        });
    }

    public function update(CustomerAddress $address, array $input, User $actor): CustomerAddress
    {
        $address->assertVersion($input['version'] ?? null);

        return DB::transaction(function () use ($address, $input, $actor): CustomerAddress {
            $before = $address->only([
                'label',
                'recipient_name',
                'recipient_phone',
                'address_line',
                'postal_code',
                'latitude',
                'longitude',
                'is_default',
                'version',
            ]);

            foreach (['label', 'recipient_name', 'address_line', 'postal_code', 'latitude', 'longitude'] as $field) {
                if (array_key_exists($field, $input)) {
                    $address->{$field} = $input[$field];
                }
            }

            if (array_key_exists('recipient_phone', $input)) {
                $address->recipient_phone = PhoneNormalizer::normalize($input['recipient_phone'])
                    ?? $input['recipient_phone'];
            }

            if (array_key_exists('is_default', $input) && $input['is_default']) {
                CustomerAddress::query()
                    ->where('customer_id', $address->customer_id)
                    ->where('id', '!=', $address->id)
                    ->update(['is_default' => false]);
                $address->is_default = true;
            } elseif (array_key_exists('is_default', $input)) {
                $address->is_default = (bool) $input['is_default'];
            }

            $address->bumpVersion();
            $address->save();

            if (! $address->is_default
                && ! CustomerAddress::query()
                    ->where('customer_id', $address->customer_id)
                    ->where('is_default', true)
                    ->exists()) {
                $fallback = CustomerAddress::query()
                    ->where('customer_id', $address->customer_id)
                    ->orderBy('id')
                    ->first();
                if ($fallback !== null) {
                    $fallback->forceFill(['is_default' => true])->save();
                }
            }

            $this->auditLogger->record(
                action: 'customer.address.update',
                resourceType: 'customer_address',
                resourceId: (string) $address->id,
                before: $before,
                after: $address->only([
                    'label',
                    'recipient_name',
                    'recipient_phone',
                    'address_line',
                    'postal_code',
                    'latitude',
                    'longitude',
                    'is_default',
                    'version',
                ]),
                actor: $actor,
            );

            return $address->fresh();
        });
    }

    public function delete(CustomerAddress $address, User $actor): void
    {
        DB::transaction(function () use ($address, $actor): void {
            $customerId = $address->customer_id;
            $wasDefault = $address->is_default;
            $addressId = $address->id;

            $address->delete();

            if ($wasDefault) {
                $fallback = CustomerAddress::query()
                    ->where('customer_id', $customerId)
                    ->orderBy('id')
                    ->first();
                if ($fallback !== null) {
                    $fallback->forceFill(['is_default' => true])->save();
                }
            }

            $this->auditLogger->record(
                action: 'customer.address.delete',
                resourceType: 'customer_address',
                resourceId: (string) $addressId,
                before: ['customer_id' => $customerId, 'was_default' => $wasDefault],
                after: ['deleted' => true],
                actor: $actor,
            );
        });
    }
}

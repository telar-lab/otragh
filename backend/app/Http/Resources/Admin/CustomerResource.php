<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\CustomerAddressResource;
use App\Models\Customer;
use App\Services\Customer\CustomerFinancialSummary;
use App\Services\Legal\MarketingConsentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/** @mixin Customer */
class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $financialSummary = $this->resource->getAttribute('financial_summary');
        if (! is_array($financialSummary)) {
            $financialSummary = app(CustomerFinancialSummary::class)->calculate($this->resource);
        }
        $attributes = $this->resource->getAttributes();
        $hasCurrentMarketingConsent = array_key_exists('current_marketing_consent_record_exists', $attributes)
            ? $this->resource->sms_marketing_consent_at !== null
                && $this->resource->sms_marketing_opt_out_at === null
                && (bool) $attributes['current_marketing_consent_record_exists']
            : app(MarketingConsentService::class)->hasActiveConsent($this->resource);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->normalized_phone,
            'membership_code' => $this->membership_code,
            'customer_code' => $this->customer_code,
            'customer_code_is_manual' => (bool) $this->customer_code_is_manual,
            'birth_date' => $this->birth_date?->format('Y-m-d'),
            'gender' => $this->gender?->value,
            'notes' => $this->notes,
            'customer_source' => $this->customer_source,
            'sms_marketing_consent_at' => $this->sms_marketing_consent_at?->toIso8601String(),
            'sms_marketing_opt_out_at' => $this->sms_marketing_opt_out_at?->toIso8601String(),
            'sms_marketing_consent_source' => $this->sms_marketing_consent_source,
            'sms_marketing_consent_is_current' => $hasCurrentMarketingConsent,
            'created_by_admin' => $this->created_by_admin,
            'is_claimed' => $this->isClaimed(),
            'claimed_at' => $this->claimed_at?->toIso8601String(),
            'total_orders' => (int) ($financialSummary['order_count'] ?? 0),
            'total_spent' => (int) ($financialSummary['paid_amount'] ?? 0),
            'financial_summary' => $financialSummary,
            'last_purchase_at' => $this->when(
                array_key_exists('last_purchase_at', $attributes),
                fn () => $this->resource->getAttribute('last_purchase_at') ? Carbon::parse($this->resource->getAttribute('last_purchase_at'), 'UTC')->toIso8601String() : null,
            ),
            'is_churn_risk' => $this->when(
                array_key_exists('is_churn_risk', $attributes),
                fn () => (bool) $this->resource->getAttribute('is_churn_risk'),
            ),
            'archived_at' => $this->archived_at?->toIso8601String(),
            'version' => $this->version,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'addresses' => $this->whenLoaded('addresses', fn () => CustomerAddressResource::collection($this->addresses)->resolve()),
        ];
    }
}

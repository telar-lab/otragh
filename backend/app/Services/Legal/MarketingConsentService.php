<?php

namespace App\Services\Legal;

use App\Enums\ConsentSource;
use App\Enums\LegalDocumentType;
use App\Models\Customer;
use App\Models\CustomerConsent;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class MarketingConsentService
{
    public function __construct(
        private readonly LegalDocumentService $documents,
    ) {}

    public function grant(Customer $customer, Request $request, ConsentSource $source = ConsentSource::Profile): CustomerConsent
    {
        $document = $this->documents->current(LegalDocumentType::MarketingConsent);
        if ($document === null || ! is_string($document->content_hash) || $document->content_hash === '') {
            throw ValidationException::withMessages([
                'accepted' => ['متن معتبر رضایت پیامک بازاریابی در دسترس نیست. لطفاً بعداً دوباره تلاش کنید.'],
            ]);
        }

        return DB::transaction(function () use ($customer, $request, $source, $document): CustomerConsent {
            $active = CustomerConsent::query()
                ->where('customer_id', $customer->id)
                ->where('legal_document_id', $document->id)
                ->where('document_type', LegalDocumentType::MarketingConsent->value)
                ->where('document_version', $document->version)
                ->where('content_hash', $document->content_hash)
                ->whereNull('withdrawn_at')
                ->first();

            if ($active !== null && $customer->sms_marketing_opt_out_at === null) {
                return $active;
            }

            $acceptedAt = now('UTC');
            CustomerConsent::query()
                ->where('customer_id', $customer->id)
                ->where('document_type', LegalDocumentType::MarketingConsent->value)
                ->whereNull('withdrawn_at')
                ->update([
                    'withdrawn_at' => $acceptedAt,
                    'withdrawal_source' => 'superseded_by_new_consent',
                    'withdrawal_ip_address' => $request->ip(),
                    'withdrawal_user_agent' => Str::limit((string) $request->userAgent(), 2000, ''),
                    'updated_at' => $acceptedAt,
                ]);

            $consent = CustomerConsent::query()->create([
                'customer_id' => $customer->id,
                'legal_document_id' => $document->id,
                'document_type' => LegalDocumentType::MarketingConsent,
                'document_version' => $document->version,
                'content_hash' => $document->content_hash,
                'accepted_at' => $acceptedAt,
                'ip_address' => $request->ip(),
                'user_agent' => Str::limit((string) $request->userAgent(), 2000, ''),
                'source' => $source,
            ]);

            $customer->forceFill([
                'sms_marketing_consent_at' => $acceptedAt,
                'sms_marketing_opt_out_at' => null,
                'sms_marketing_consent_source' => $source->value,
            ])->save();

            return $consent;
        });
    }

    public function withdraw(Customer $customer, Request $request, string $source): void
    {
        DB::transaction(function () use ($customer, $request, $source): void {
            $withdrawnAt = now('UTC');
            CustomerConsent::query()
                ->where('customer_id', $customer->id)
                ->where('document_type', LegalDocumentType::MarketingConsent->value)
                ->whereNull('withdrawn_at')
                ->update([
                    'withdrawn_at' => $withdrawnAt,
                    'withdrawal_source' => Str::limit($source, 32, ''),
                    'withdrawal_ip_address' => $request->ip(),
                    'withdrawal_user_agent' => Str::limit((string) $request->userAgent(), 2000, ''),
                    'updated_at' => $withdrawnAt,
                ]);

            $customer->forceFill([
                'sms_marketing_opt_out_at' => $withdrawnAt,
            ])->save();
        });
    }

    /**
     * Add the current published marketing-consent state to a customer list query
     * so serializing a page does not issue one consent query per customer.
     *
     * @param  Builder<Customer>  $query
     * @return Builder<Customer>
     */
    public function withCurrentConsentExists(Builder $query): Builder
    {
        $document = $this->documents->current(LegalDocumentType::MarketingConsent);
        if ($document === null) {
            return $query->addSelect(DB::raw('0 as current_marketing_consent_record_exists'));
        }

        return $query->withExists([
            'consents as current_marketing_consent_record_exists' => static function (Builder $consents) use ($document): void {
                $consents
                    ->where('legal_document_id', $document->id)
                    ->where('document_type', LegalDocumentType::MarketingConsent->value)
                    ->where('document_version', $document->version)
                    ->where('content_hash', $document->content_hash)
                    ->whereNull('withdrawn_at');
            },
        ]);
    }

    public function hasActiveConsent(Customer $customer): bool
    {
        $document = $this->documents->current(LegalDocumentType::MarketingConsent);
        if (
            $document === null
            || $customer->sms_marketing_consent_at === null
            || $customer->sms_marketing_opt_out_at !== null
        ) {
            return false;
        }

        return $customer->consents()
            ->where('legal_document_id', $document->id)
            ->where('document_type', LegalDocumentType::MarketingConsent->value)
            ->where('document_version', $document->version)
            ->where('content_hash', $document->content_hash)
            ->whereNull('withdrawn_at')
            ->exists();
    }

    /**
     * Restrict a customer query to customers who accepted the currently published
     * marketing-consent document and have not withdrawn that consent.
     *
     * @param  Builder<Customer>  $query
     * @return Builder<Customer>
     */
    public function applyToQuery(Builder $query): Builder
    {
        $document = $this->documents->current(LegalDocumentType::MarketingConsent);
        if ($document === null) {
            return $query->whereRaw('1 = 0');
        }

        return $query
            ->whereNotNull('sms_marketing_consent_at')
            ->whereNull('sms_marketing_opt_out_at')
            ->whereHas('consents', static function (Builder $consents) use ($document): void {
                $consents
                    ->where('legal_document_id', $document->id)
                    ->where('document_type', LegalDocumentType::MarketingConsent->value)
                    ->where('document_version', $document->version)
                    ->where('content_hash', $document->content_hash)
                    ->whereNull('withdrawn_at');
            });
    }
}

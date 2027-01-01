<?php

namespace App\\Http\\Controllers\\Api\\V1\\Admin;

use App\\Enums\\LegalDocumentType;
use App\\Http\\Controllers\\Controller;
use App\\Models\\CustomerConsent;
use App\\Support\\ApiResponse;
use Illuminate\\Database\\Eloquent\\Builder;
use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;

final class ConsentController extends Controller
{
    /**
     * Business-scoped, redacted marketing-consent history.
     * Raw legal evidence (IP, user-agent and content hash) is restricted to
     * dedicated legal/audit workflows and is not exposed by this projection.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'customer_id' => ['sometimes', 'integer', 'min:1'],
        ]);

        $businessId = (int) $request->attributes->get('business_id');
        if ($businessId < 1) {
            abort(403);
        }

        $query = CustomerConsent::query()
            ->where('document_type', LegalDocumentType::MarketingConsent->value)
            ->whereHas('customer', static function (Builder $customers) use ($businessId): void {
                $customers->forBusiness($businessId);
            })
            ->orderByDesc('accepted_at')
            ->orderByDesc('id');

        if (isset($validated['customer_id'])) {
            $query->where('customer_id', (int) $validated['customer_id']);
        }

        $paginator = $query->paginate((int) ($validated['per_page'] ?? 25));
        $rows = $paginator->getCollection()->map(static function (CustomerConsent $consent): array {
            return [
                'id' => (int) $consent->id,
                'customer_id' => (int) $consent->customer_id,
                'document_type' => $consent->document_type->value,
                'document_version' => (int) $consent->document_version,
                'accepted_at' => $consent->accepted_at->toIso8601String(),
                'source' => $consent->source->value,
                'withdrawn_at' => $consent->withdrawn_at?->toIso8601String(),
            ];
        })->values()->all();

        return ApiResponse::success(
            $rows,
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }
}

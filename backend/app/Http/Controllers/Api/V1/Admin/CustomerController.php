<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\LegalDocumentType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArchiveCustomerRequest;
use App\Http\Requests\Admin\MergeCustomerRequest;
use App\Http\Requests\Admin\StoreCustomerRequest;
use App\Http\Requests\Admin\UpdateCustomerRequest;
use App\Http\Resources\Admin\CustomerResource;
use App\Http\Resources\AdminOrderResource;
use App\Models\Customer;
use App\Models\CustomerConsent;
use App\Services\Customer\AdminCustomerService;
use App\Services\Legal\MarketingConsentService;
use App\Support\ApiResponse;
use App\Support\CustomerSearchNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CustomerController extends Controller
{
    public function index(Request $request, AdminCustomerService $customers): JsonResponse
    {
        $this->authorize('viewAny', Customer::class);

        $request->validate([
            'search' => ['sometimes', 'string', 'max:100'],
        ]);

        $paginator = $customers->list($request->query());

        return ApiResponse::success(
            CustomerResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    /**
     * Redacted customer support profile for an explicitly authorized business.
     * Financial, address, notes, demographic and marketing-consent data are excluded.
     */
    public function support(Request $request, int $customerId): JsonResponse
    {
        $customer = $this->customerInBusiness($request, $customerId);

        return ApiResponse::success([
            'id' => (int) $customer->id,
            'name' => $customer->name,
            'phone' => $customer->normalized_phone,
            'customer_code' => $customer->customer_code,
            'membership_code' => $customer->membership_code,
            'is_claimed' => $customer->isClaimed(),
            'claimed_at' => $customer->claimed_at?->toIso8601String(),
            'created_at' => $customer->created_at?->toIso8601String(),
        ]);
    }

    /**
     * Marketing consent status is a separate capability from customer support.
     * Raw consent evidence (IP, user-agent and content hash) is never serialized.
     */
    public function marketingConsent(
        Request $request,
        int $customerId,
        MarketingConsentService $consents,
    ): JsonResponse {
        $customer = $this->customerInBusiness($request, $customerId);
        $latest = CustomerConsent::query()
            ->where('customer_id', $customer->id)
            ->where('document_type', LegalDocumentType::MarketingConsent->value)
            ->orderByDesc('accepted_at')
            ->orderByDesc('id')
            ->first();

        $isCurrent = $consents->hasActiveConsent($customer);
        $status = match (true) {
            $latest === null => 'not_granted',
            $isCurrent => 'current',
            $latest->withdrawn_at !== null => 'withdrawn',
            default => 'outdated',
        };

        $customerIdentity = ['id' => (int) $customer->id];
        if ($isCurrent) {
            $customerIdentity += [
                'name' => $customer->name,
                'phone' => $customer->normalized_phone,
                'customer_code' => $customer->customer_code,
                'membership_code' => $customer->membership_code,
            ];
        }

        return ApiResponse::success([
            'customer' => $customerIdentity,
            'marketing_consent' => [
                'status' => $status,
                'is_current' => $isCurrent,
                'accepted_at' => $latest?->accepted_at?->toIso8601String(),
                'withdrawn_at' => $latest?->withdrawn_at?->toIso8601String(),
                'document_version' => $latest?->document_version,
                'source' => $latest?->source?->value,
            ],
        ]);
    }

    private function customerInBusiness(Request $request, int $customerId): Customer
    {
        $businessId = (int) $request->attributes->get('business_id');
        if ($businessId < 1) {
            abort(403);
        }

        return Customer::query()
            ->forBusiness($businessId)
            ->whereNull('archived_at')
            ->findOrFail($customerId);
    }

    /**
     * Minimal customer lookup for a cashier's explicitly authorized business.
     * This projection intentionally excludes financial, consent, address and notes data.
     */
    public function posLookup(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['required', 'string', 'min:2', 'max:100'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $businessId = (int) $request->attributes->get('business_id');
        if ($businessId < 1) {
            abort(403);
        }

        $searchText = CustomerSearchNormalizer::text($validated['search']);
        $searchPhone = CustomerSearchNormalizer::phone($validated['search']);
        // Use an explicit LIKE escape character so wildcard behavior is
        // consistent across MySQL and SQLite test/runtime configurations.
        $escapeLike = static fn (string $value): string => strtr($value, [
            '!' => '!!',
            '%' => '!%',
            '_' => '!_',
        ]);
        $textPattern = '%'.$escapeLike($searchText).'%';
        $phonePattern = '%'.$escapeLike($searchPhone).'%';

        $customers = Customer::query()
            ->forBusiness($businessId)
            ->whereNull('archived_at')
            ->where(function ($query) use ($searchText, $searchPhone, $textPattern, $phonePattern): void {
                $hasText = $searchText !== '';
                $hasPhone = $searchPhone !== '';

                if ($hasText) {
                    $query->whereRaw("search_name LIKE ? ESCAPE '!'", [$textPattern])
                        ->orWhereRaw("search_codes LIKE ? ESCAPE '!'", [$textPattern]);
                }

                if ($hasPhone) {
                    if ($hasText) {
                        $query->orWhereRaw("search_phone LIKE ? ESCAPE '!'", [$phonePattern]);
                    } else {
                        $query->whereRaw("search_phone LIKE ? ESCAPE '!'", [$phonePattern]);
                    }
                }

                if (! $hasText && ! $hasPhone) {
                    $query->whereRaw('1 = 0');
                }
            })
            ->orderBy('name')
            ->limit((int) ($validated['limit'] ?? 20))
            ->get(['id', 'name', 'normalized_phone', 'customer_code', 'membership_code']);

        return ApiResponse::success($customers->map(static fn (Customer $customer): array => [
            'id' => (int) $customer->id,
            'name' => $customer->name,
            'phone' => $customer->normalized_phone,
            'customer_code' => $customer->customer_code,
            'membership_code' => $customer->membership_code,
        ])->values()->all());
    }

    public function store(StoreCustomerRequest $request, AdminCustomerService $customers): JsonResponse
    {
        $customer = $customers->create($request->validated(), $request->user());

        return ApiResponse::success(CustomerResource::make($customer)->resolve(), status: 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        $this->authorize('view', $customer);

        $customer->load('addresses');

        return ApiResponse::success(CustomerResource::make($customer)->resolve());
    }

    public function update(UpdateCustomerRequest $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $updated = $customers->update($customer, $request->validated(), $request->user());

        return ApiResponse::success(CustomerResource::make($updated)->resolve());
    }

    public function destroy(ArchiveCustomerRequest $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $archived = $customers->archive($customer, $request->validated(), $request->user());

        return ApiResponse::success([
            'archived' => true,
            'customer' => CustomerResource::make($archived)->resolve(),
        ]);
    }

    public function merge(MergeCustomerRequest $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $target = $customers->merge($customer, $request->validated(), $request->user());

        return ApiResponse::success([
            'merged' => true,
            'customer' => CustomerResource::make($target)->resolve(),
        ]);
    }

    public function orders(Request $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $this->authorize('view', $customer);

        $paginator = $customers->ordersFor($customer, $request->query());

        return ApiResponse::success(
            AdminOrderResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }
}

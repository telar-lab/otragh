<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecordCustomerReceiptRequest;
use App\Http\Requests\Admin\ReverseCustomerReceiptRequest;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Services\Customer\CustomerFinancialSummary;
use App\Services\Customer\CustomerReceiptService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class CustomerReceiptController extends Controller
{
    public function index(Customer $customer, CustomerReceiptService $receipts): JsonResponse
    {
        $this->authorize('view', $customer);

        return ApiResponse::success($receipts->listFor($customer));
    }

    public function store(
        RecordCustomerReceiptRequest $request,
        Customer $customer,
        CustomerReceiptService $receipts,
        CustomerFinancialSummary $financialSummary,
    ): JsonResponse {
        $result = $receipts->record($customer, $request->validated(), $request->user());

        return ApiResponse::success([
            'receipt' => $receipts->toArray($result['receipt']),
            'created' => $result['created'],
            'financial_summary' => $financialSummary->calculate($customer),
        ], status: 201);
    }

    public function reverse(
        ReverseCustomerReceiptRequest $request,
        Customer $customer,
        CustomerReceipt $receipt,
        CustomerReceiptService $receipts,
        CustomerFinancialSummary $financialSummary,
    ): JsonResponse {
        $this->authorize('view', $customer);

        if ((int) $receipt->customer_id !== (int) $customer->id) {
            abort(404);
        }

        $result = $receipts->reverse($receipt, $request->user(), (string) $request->validated('reason'));

        return ApiResponse::success([
            'receipt' => $receipts->toArray($result['receipt']),
            'reversed' => $result['reversed'],
            'financial_summary' => $financialSummary->calculate($customer),
        ]);
    }

    public function legacyUnreconciled(
        Customer $customer,
        CustomerReceiptService $receipts,
    ): JsonResponse {
        $this->authorize('view', $customer);

        return ApiResponse::success($receipts->legacyUnreconciled($customer));
    }
}

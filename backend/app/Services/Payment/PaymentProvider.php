<?php

namespace App\Services\Payment;

use Illuminate\Support\Carbon;

interface PaymentProvider
{
    /**
     * Start a payment session.
     *
     * `orderId` is the stable, unique order identifier sent to the provider as its own
     * `orderId` field; `description` is human-readable copy and is never used as an id.
     *
     * @return array{authority: string, redirect_url: string, expires_at: ?Carbon}
     */
    public function requestPayment(int $amountTomans, string $orderId, string $description, string $callbackUrl, ?string $mobile = null): array;

    /**
     * Server-side verification of a payment session.
     *
     * `state` is the settlement decision:
     * - `paid`: the provider confirms a successful payment for the exact stored amount;
     * - `unpaid`: the provider definitively reports no successful payment;
     * - `review_required`: the payment is neither settled nor failed automatically (reported
     *   amount differs from the stored amount, or the provider reports a refund/reversal);
     *   the payment stays reconcilable and needs a financial review;
     * - `unknown`: the answer is inconclusive (transport/config/incomplete payload), so the
     *   payment must stay pending and be retried, never settled or failed.
     *
     * `amount` and `expected_amount` are the reported and expected Rial amounts when the
     * provider exposes them, so a discrepancy can be investigated later. `status` is the
     * provider's own transaction status (Zibal: the status table value, including the refund
     * states 15/16/18) and is stored alongside them for the same reason.
     *
     * @return array{ok: bool, already_verified: bool, ref_id: ?string, card_pan: ?string, code: int, state: string, status?: ?int, amount?: ?int, expected_amount?: ?int}
     */
    public function verifyPayment(string $authority, int $amountTomans): array;

    /**
     * Provider-side status lookup used to reconcile pending payments.
     *
     * `supported` is false for providers without an inquiry endpoint; the caller then falls
     * back to verify. `state` is one of:
     * - `paid`: the provider reports a verified payment;
     * - `verify_required`: the payment happened but is not verified yet (Zibal status 2);
     * - `pending`: still awaiting payment;
     * - `failed`: definitively unsuccessful (documented decline statuses only);
     * - `review_required`: refund/reversal states: money moved, so the payment needs review
     *   and must be neither settled nor failed automatically;
     * - `unknown`: inconclusive (configuration errors, missing or malformed payload).
     *
     * Inquiry never settles a payment on its own: `paid` and `verify_required` only ask the
     * caller to run a server-side verify.
     *
     * @return array{supported: bool, ok: bool, state: string, status: ?int, amount: ?int, ref_id: ?string, code: int}
     */
    public function inquiryPayment(string $authority): array;
}

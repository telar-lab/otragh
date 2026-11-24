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
     * - `unknown`: the answer is inconclusive (transport/config/incomplete payload), so the
     *   payment must stay pending and be retried, never settled or failed.
     *
     * @return array{ok: bool, already_verified: bool, ref_id: ?string, card_pan: ?string, code: int, state: string}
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
     * - `failed`: definitively unsuccessful;
     * - `unknown`: inconclusive.
     *
     * Inquiry never settles a payment on its own: `paid` and `verify_required` only ask the
     * caller to run a server-side verify.
     *
     * @return array{supported: bool, ok: bool, state: string, status: ?int, amount: ?int, ref_id: ?string, code: int}
     */
    public function inquiryPayment(string $authority): array;
}

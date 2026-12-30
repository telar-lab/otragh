<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Services\Payment\PaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

final class FakePaymentCallbackController extends Controller
{
    /**
     * Local/testing-only browser return endpoint for the deterministic fake provider.
     * It never contacts an external gateway and is unavailable in Staging/Production.
     */
    public function __invoke(Request $request, PaymentService $payments): RedirectResponse
    {
        abort_unless(
            app()->environment(['local', 'testing'])
            && (string) config('otragh.payment.driver') === 'fake',
            404,
        );

        $trackId = (string) $request->query('trackId', '');
        if ($trackId === '' || strlen($trackId) > 64 || ! ctype_digit($trackId)) {
            return redirect()->to(rtrim((string) config('app.url'), '/').'/orders?payment=invalid');
        }

        $rawLinkId = $request->query('paymentLinkId');
        $paymentLinkId = is_string($rawLinkId) && ctype_digit($rawLinkId) ? (int) $rawLinkId : null;
        $metadata = [
            'success' => $this->safeQueryValue($request, 'success'),
            'status' => $this->safeQueryValue($request, 'status'),
            'orderId' => $this->safeQueryValue($request, 'orderId'),
        ];

        $result = $payments->handleFakeCallback(
            $trackId,
            $metadata,
            $paymentLinkId,
            $this->safeQueryValue($request, 'paymentLinkSignature'),
        );

        if ($result['payment'] === null) {
            if ($result['payment_link_id'] !== null) {
                $linkRedirect = $payments->pendingLinkCallbackRedirectUrl($result['payment_link_id'], $trackId);
                if ($linkRedirect !== null) {
                    return redirect()->to($linkRedirect);
                }
            }

            return redirect()->to(rtrim((string) config('app.url'), '/').'/orders?payment=pending');
        }

        return redirect()->to($payments->resultRedirectUrl($result['payment'], $result['outcome']));
    }

    private function safeQueryValue(Request $request, string $key): ?string
    {
        $value = $request->query($key);

        if (! is_string($value) || strlen($value) > 64) {
            return null;
        }

        return $value;
    }
}

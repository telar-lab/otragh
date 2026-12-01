<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Services\Payment\PaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

final class ZarinpalCallbackController extends Controller
{
    /**
     * Public GET endpoint Zarinpal redirects the customer's browser to after payment.
     * Not behind Sanctum - authenticity is established server-to-server via verifyPayment,
     * never trusted from the query string alone.
     */
    public function __invoke(Request $request, PaymentService $payments): RedirectResponse
    {
        $authority = (string) $request->query('Authority', '');
        $status = (string) $request->query('Status', 'NOK');

        if ($authority === '') {
            return redirect()->to(rtrim((string) config('app.url'), '/').'/orders?payment=invalid');
        }

        $result = $payments->handleZarinpalCallback($authority, $status);

        if ($result['payment'] === null) {
            return redirect()->to(rtrim((string) config('app.url'), '/').'/orders?payment=not_found');
        }

        return redirect()->to($payments->resultRedirectUrl($result['payment'], $result['outcome']));
    }
}

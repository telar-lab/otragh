<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Services\Payment\PaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

final class ZibalCallbackController extends Controller
{
    /**
     * Public browser-return endpoint for Zibal (?trackId=...&success=...).
     *
     * The query string is untrusted: settlement only happens after the server calls
     * Zibal's /v1/verify and confirms the amount for the stored payment.
     */
    public function __invoke(Request $request, PaymentService $payments): RedirectResponse
    {
        $trackId = (string) $request->query('trackId', '');

        if ($trackId === '') {
            return redirect()->to(rtrim((string) config('app.url'), '/').'/orders?payment=invalid');
        }

        $result = $payments->handleZibalCallback($trackId);

        if ($result['payment'] === null) {
            return redirect()->to(rtrim((string) config('app.url'), '/').'/orders?payment=not_found');
        }

        return redirect()->to($payments->resultRedirectUrl($result['payment'], $result['outcome']));
    }
}

<?php

namespace App\Http\Controllers\Api\Debug;

use App\Http\Controllers\Controller;
use App\Services\Sms\SmsIrProvider;
use App\Services\Sms\SmsProvider;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Throwable;

// Non-production diagnostic API, gated by OTRAGH_DEBUG_TOKEN. See docs/deployment/CPANEL_BACKEND.md "Temporary diagnostic API". Remove in Phase 5 production-readiness cleanup (docs/backend/BACKEND_PLAN.md).
final class TempDebugController extends Controller
{
    public function logs(Request $request): JsonResponse
    {
        $this->assertAllowed($request);

        $lines = min((int) $request->query('lines', 200), 1000);
        $grep = $request->query('grep');
        $path = storage_path('logs/laravel.log');

        if (! is_file($path)) {
            return response()->json(['lines' => []]);
        }

        $all = file($path, FILE_IGNORE_NEW_LINES) ?: [];
        $tail = array_slice($all, -$lines);

        if (is_string($grep) && $grep !== '') {
            $tail = array_values(array_filter(
                $tail,
                fn (string $line): bool => str_contains(strtolower($line), strtolower($grep))
            ));
        }

        return response()->json(['lines' => $tail]);
    }

    public function sessions(Request $request): JsonResponse
    {
        $this->assertAllowed($request);

        $limit = min((int) $request->query('limit', 10), 50);

        $rows = DB::table('sessions')
            ->orderByDesc('last_activity')
            ->limit($limit)
            ->get(['id', 'user_id', 'last_activity', 'ip_address'])
            ->map(fn ($row) => [
                'id' => $row->id,
                'user_id' => $row->user_id,
                'last_activity' => $row->last_activity,
                'last_activity_at' => Carbon::createFromTimestamp($row->last_activity)->toIso8601String(),
                'ip_address' => $row->ip_address,
            ]);

        return response()->json(['sessions' => $rows]);
    }

    public function otpTest(Request $request, string $challengeId): JsonResponse
    {
        abort_unless(app()->environment(['local', 'testing']), 404);
        $this->assertAllowed($request);

        if (! preg_match('/^[0-9a-fA-F-]{36}$/', $challengeId)) {
            abort(404);
        }

        $code = cache()->get('otp:test:'.$challengeId);
        if (! is_string($code) || $code === '') {
            abort(404);
        }

        return response()->json(['challenge_id' => $challengeId, 'code' => $code]);
    }

    public function smsMessages(Request $request): JsonResponse
    {
        $this->assertAllowed($request);

        $limit = min((int) $request->query('limit', 10), 50);
        $status = $request->query('status');

        $query = DB::table('sms_messages')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->select(['id', 'order_id', 'customer_id', 'status', 'failure_reason', 'provider_message_id', 'cost', 'sent_at', 'created_at']);

        if (is_string($status) && $status !== '') {
            $query->where('status', $status);
        }

        return response()->json(['sms_messages' => $query->get()]);
    }

    public function smsConfig(Request $request): JsonResponse
    {
        $this->assertAllowed($request);

        $raw = trim((string) config('services.smsir.line_number'));
        $digits = preg_replace('/\D+/', '', $raw) ?? '';
        $accountLines = [];
        $providerStatus = null;
        $providerMessage = null;

        try {
            $response = Http::withHeaders([
                'Accept' => 'application/json',
                'x-api-key' => (string) config('services.smsir.api_key'),
            ])->timeout(15)->get('https://api.sms.ir/v1/line');
            $providerStatus = $response->json('status');
            $providerMessage = $response->json('message');
            $data = $response->json('data');
            if (is_array($data)) {
                $accountLines = $data;
            }
        } catch (Throwable) {
            $providerMessage = 'line list request failed';
        }

        $matches = false;
        foreach ($accountLines as $n) {
            if ((string) $n === $raw || (string) $n === $digits) {
                $matches = true;
                break;
            }
        }

        return response()->json([
            'driver' => config('otragh.sms.driver'),
            'line_configured' => $raw !== '',
            'line_raw_length' => strlen($raw),
            'line_digit_count' => strlen($digits),
            'line_is_all_digits' => $raw !== '' && ctype_digit($raw),
            'int_cast_equals_raw' => $raw !== '' && (string) ((int) $raw) === $raw,
            'smsir_line_count' => count($accountLines),
            'smsir_line_digit_counts' => array_map(fn ($n) => strlen((string) $n), $accountLines),
            'configured_matches_account_line' => $matches,
            'provider_status' => $providerStatus,
            'provider_message' => is_string($providerMessage) ? $providerMessage : null,
        ]);
    }

    public function smsDelivery(Request $request): JsonResponse
    {
        $this->assertAllowed($request);

        $id = (int) $request->query('id');
        $row = DB::table('sms_messages')->where('id', $id)->first([
            'id', 'order_id', 'status', 'provider_message_id', 'failure_reason', 'sent_at',
        ]);
        if ($row === null) {
            abort(404);
        }

        $providerMessageId = is_string($row->provider_message_id) ? $row->provider_message_id : '';
        $bound = app(SmsProvider::class);
        $report = $providerMessageId === '' || ! $bound instanceof SmsIrProvider
            ? [
                'delivery_state' => null,
                'delivery_label' => null,
                'http' => 0,
                'provider_status' => null,
                'provider_message' => $providerMessageId === '' ? 'no provider_message_id' : 'smsir driver not active',
            ]
            : $bound->fetchDeliveryReport($providerMessageId);

        return response()->json([
            'sms_message_id' => $row->id,
            'order_id' => $row->order_id,
            'our_status' => $row->status,
            'failure_reason' => $row->failure_reason,
            'provider_message_id' => $row->provider_message_id,
            'sent_at' => $row->sent_at,
            'smsir' => $report,
        ]);
    }

    public function sessionTrace(Request $request): JsonResponse
    {
        $this->assertAllowed($request);

        $cookieName = config('session.cookie');
        $rawCookiePresent = $request->cookies->get($cookieName) !== null;
        $resolvedId = $request->hasSession() ? $request->session()->getId() : null;

        $dbRow = $resolvedId
            ? DB::table('sessions')->where('id', $resolvedId)->first(['id', 'user_id', 'last_activity'])
            : null;

        return response()->json([
            'server_time' => microtime(true),
            'cookie_name' => $cookieName,
            'raw_cookie_present' => $rawCookiePresent,
            'resolved_session_id' => $resolvedId,
            'auth_check' => Auth::check(),
            'auth_id' => Auth::id(),
            'db_row_for_this_session' => $dbRow,
            'session_keys' => array_keys($request->session()->all()),
            'manual_decrypt' => $this->manualDecryptRawCookie($request, $cookieName),
        ]);
    }

    /**
     * Bypasses the already-applied EncryptCookies middleware by re-parsing the raw
     * Cookie header, to determine whether the session cookie decrypts successfully
     * independent of what Store::start() ended up doing with it.
     */
    private function manualDecryptRawCookie(Request $request, string $cookieName): array
    {
        $rawHeader = (string) $request->headers->get('cookie', '');
        $rawValue = null;

        foreach (explode(';', $rawHeader) as $part) {
            $part = trim($part);
            if (str_starts_with($part, $cookieName.'=')) {
                $rawValue = rawurldecode(substr($part, strlen($cookieName) + 1));
                break;
            }
        }

        if ($rawValue === null) {
            return ['found_in_raw_header' => false];
        }

        try {
            $decrypted = Crypt::decrypt($rawValue, false);

            return [
                'found_in_raw_header' => true,
                'decrypt_success' => true,
                'decrypted_value' => $decrypted,
                'raw_value_length' => strlen($rawValue),
            ];
        } catch (DecryptException $e) {
            return [
                'found_in_raw_header' => true,
                'decrypt_success' => false,
                'decrypt_error' => $e->getMessage(),
                'raw_value_length' => strlen($rawValue),
            ];
        }
    }

    private function assertAllowed(Request $request): void
    {
        $token = config('otragh.debug_api.token');

        if (app()->environment('production') || ! is_string($token) || $token === '' || ! hash_equals($token, (string) $request->header('X-Debug-Token'))) {
            abort(404);
        }
    }
}

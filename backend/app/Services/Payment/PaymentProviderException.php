<?php

namespace App\Services\Payment;

use RuntimeException;
use Throwable;

final class PaymentProviderException extends RuntimeException
{
    public const OUTCOME_UNKNOWN = 'unknown';

    public const OUTCOME_FAILED = 'failed';

    public function __construct(
        string $message,
        public readonly string $outcome = self::OUTCOME_UNKNOWN,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public function isDefinitiveFailure(): bool
    {
        return $this->outcome === self::OUTCOME_FAILED;
    }
}

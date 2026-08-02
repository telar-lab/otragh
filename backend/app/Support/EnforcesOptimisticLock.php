<?php

namespace App\Support;

use Symfony\Component\HttpKernel\Exception\HttpException;

trait EnforcesOptimisticLock
{
    public function assertVersion(?int $expected): void
    {
        if ($expected === null) {
            throw new HttpException(422, 'Version is required for this update.');
        }

        if ((int) $this->version !== $expected) {
            throw new HttpException(409, 'Resource version conflict.');
        }
    }

    public function bumpVersion(): void
    {
        $this->version = (int) $this->version + 1;
    }
}

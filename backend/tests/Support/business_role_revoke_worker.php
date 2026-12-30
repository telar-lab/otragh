<?php

declare(strict_types=1);

use App\Models\BusinessMembership;
use App\Models\StaffRole;
use App\Models\User;
use App\Services\Authorization\BusinessRoleAssignmentService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Validation\ValidationException;

$backendRoot = dirname(__DIR__, 2);
require $backendRoot.'/vendor/autoload.php';

$app = require $backendRoot.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$membershipId = (int) ($argv[1] ?? 0);
$actorId = (int) ($argv[2] ?? 0);
$roleId = (int) ($argv[3] ?? 0);
$readyFile = (string) ($argv[4] ?? '');
$barrierFile = (string) ($argv[5] ?? '');

if ($membershipId < 1 || $actorId < 1 || $roleId < 1 || $readyFile === '' || $barrierFile === '') {
    fwrite(STDERR, "Invalid business role concurrency worker arguments.\n");
    exit(64);
}

file_put_contents($readyFile, 'ready');
$deadline = microtime(true) + 15;
while (! is_file($barrierFile)) {
    if (microtime(true) >= $deadline) {
        fwrite(STDERR, "Business role concurrency barrier timed out.\n");
        exit(70);
    }
    usleep(10000);
}

$membership = BusinessMembership::query()->findOrFail($membershipId);
$actor = User::query()->findOrFail($actorId);
$role = StaffRole::query()->findOrFail($roleId);

try {
    $changed = app(BusinessRoleAssignmentService::class)->revokeRole(
        $membership,
        $role,
        $actor,
        'Concurrent last-owner revocation test',
    );

    echo json_encode(['status' => $changed ? 'revoked' : 'unchanged'], JSON_THROW_ON_ERROR);
} catch (ValidationException) {
    echo json_encode(['status' => 'blocked'], JSON_THROW_ON_ERROR);
} catch (AuthorizationException $exception) {
    fwrite(STDERR, $exception->getMessage()."\n");
    exit(77);
}

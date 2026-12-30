<?php

namespace Database\Seeders;

use App\Models\Customer;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Creates deterministic-scope synthetic identities for the local Playwright
 * workflow. This seeder is intentionally unavailable outside APP_ENV=testing.
 */
class LocalE2eSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('testing')) {
            throw new RuntimeException('Local E2E fixtures may only be seeded in the testing environment.');
        }

        Customer::factory()
            ->adminCreated()
            ->count(3)
            ->create();

        foreach (['09110000001', '09110000002'] as $phone) {
            Customer::factory()
                ->adminCreated()
                ->create([
                    'normalized_phone' => $phone,
                    'name' => 'Local E2E Customer',
                ]);
        }
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now('UTC');

        DB::table('sales_channels')->insertOrIgnore([
            [
                'code' => 'storefront',
                'name' => 'Storefront',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'code' => 'pos',
                'name' => 'POS',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }

    public function down(): void
    {
        // System reference rows are intentionally retained on rollback.
        // They may predate this migration or be referenced by existing orders.
    }
};

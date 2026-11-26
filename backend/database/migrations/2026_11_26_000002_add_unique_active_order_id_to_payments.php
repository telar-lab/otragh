<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('payments', 'active_order_id')) {
            throw new RuntimeException(
                'D1 unique index migration blocked: lifecycle columns must be installed first.'
            );
        }

        $duplicateActiveOrders = DB::table('payments')
            ->select('active_order_id')
            ->whereNotNull('active_order_id')
            ->groupBy('active_order_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($duplicateActiveOrders) {
            throw new RuntimeException(
                'D1 unique index migration blocked: duplicate active_order_id values exist; do not delete rows automatically.'
            );
        }

        Schema::table('payments', function (Blueprint $table): void {
            $table->unique('active_order_id', 'payments_active_order_id_unique');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table): void {
            $table->dropUnique('payments_active_order_id_unique');
        });
    }
};

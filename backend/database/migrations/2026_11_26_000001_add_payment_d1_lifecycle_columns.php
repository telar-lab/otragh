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
        $duplicateActiveOrders = DB::table('payments')
            ->select('order_id')
            ->whereIn('status', ['pending', 'redirected'])
            ->groupBy('order_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($duplicateActiveOrders) {
            throw new RuntimeException(
                'D1 migration blocked: Q2 must be zero; multiple active payments exist for at least one order.'
            );
        }

        $paidOrdersWithActivePayments = DB::table('payments as active')
            ->join('payments as paid', 'paid.order_id', '=', 'active.order_id')
            ->whereIn('active.status', ['pending', 'redirected'])
            ->where('paid.status', 'paid')
            ->exists();

        if ($paidOrdersWithActivePayments) {
            throw new RuntimeException(
                'D1 migration blocked: an order has both a paid payment and an active payment; manual reconciliation is required.'
            );
        }

        Schema::table('payments', function (Blueprint $table): void {
            if (! Schema::hasColumn('payments', 'active_order_id')) {
                $table->unsignedBigInteger('active_order_id')->nullable()->after('order_id');
            }

            if (! Schema::hasColumn('payments', 'redirect_url')) {
                $table->string('redirect_url', 2048)->nullable()->after('return_url');
            }

            if (! Schema::hasColumn('payments', 'request_state')) {
                $table->string('request_state', 16)->default('terminal')->after('status');
            }

            if (! Schema::hasColumn('payments', 'request_started_at')) {
                $table->timestamp('request_started_at')->nullable();
            }

            if (! Schema::hasColumn('payments', 'request_completed_at')) {
                $table->timestamp('request_completed_at')->nullable();
            }

            if (! Schema::hasColumn('payments', 'recheck_claimed_at')) {
                $table->timestamp('recheck_claimed_at')->nullable();
            }

            if (! Schema::hasColumn('payments', 'last_rechecked_at')) {
                $table->timestamp('last_rechecked_at')->nullable();
            }
        });

        DB::table('payments')
            ->whereIn('status', ['pending', 'redirected'])
            ->whereNull('active_order_id')
            ->update([
                'active_order_id' => DB::raw('order_id'),
                'request_state' => DB::raw("CASE WHEN authority IS NULL THEN 'unknown' ELSE 'ready' END"),
                'request_started_at' => DB::raw('created_at'),
            ]);
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table): void {
            $columns = [
                'last_rechecked_at',
                'recheck_claimed_at',
                'request_completed_at',
                'request_started_at',
                'request_state',
                'redirect_url',
                'active_order_id',
            ];

            foreach ($columns as $column) {
                if (Schema::hasColumn('payments', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_receipts', function (Blueprint $table): void {
            // Reversal never deletes a receipt; it records who reversed it, when and why.
            $table->timestamp('reversed_at')->nullable()->after('idempotency_key');
            $table->foreignId('reversed_by_user_id')->nullable()->after('reversed_at')
                ->constrained('users')->nullOnDelete();
            $table->string('reversal_reason', 500)->nullable()->after('reversed_by_user_id');
        });

        Schema::table('customer_receipt_allocations', function (Blueprint $table): void {
            $table->timestamp('reversed_at')->nullable()->after('amount');
            // Links the allocation to the authoritative paid ledger row it created.
            $table->foreignId('payment_id')->nullable()->after('reversed_at')
                ->constrained('payments')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('customer_receipt_allocations', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('payment_id');
            $table->dropColumn('reversed_at');
        });

        Schema::table('customer_receipts', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('reversed_by_user_id');
            $table->dropColumn(['reversed_at', 'reversal_reason']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_receipts', function (Blueprint $table): void {
            // Binds an idempotency key to the canonical receipt attempt payload.
            // Nullable keeps pre-existing receipts readable; replay fallback compares
            // their persisted receipt/allocation fields when no fingerprint exists.
            $table->char('request_fingerprint', 64)->nullable()->after('idempotency_key');
        });
    }

    public function down(): void
    {
        Schema::table('customer_receipts', function (Blueprint $table): void {
            $table->dropColumn('request_fingerprint');
        });
    }
};

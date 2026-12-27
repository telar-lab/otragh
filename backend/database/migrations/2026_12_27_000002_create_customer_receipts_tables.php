<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            // Distinguishes new intentional deferred (credit) invoices from historical
            // POS rows whose payment state is simply unknown.
            $table->string('settlement_terms', 16)->default('immediate')->after('payment_method');
            $table->index(['settlement_terms', 'customer_id']);
        });

        Schema::create('customer_receipts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('customer_id')->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('amount');
            $table->string('currency', 8)->default('IRT');
            $table->string('tender', 16);
            $table->string('reference', 128)->nullable();
            $table->string('note', 1000)->nullable();
            $table->timestamp('received_at');
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('idempotency_key', 128)->nullable()->unique();
            $table->timestamps();

            $table->index(['customer_id', 'received_at']);
        });

        Schema::create('customer_receipt_allocations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('receipt_id')->constrained('customer_receipts')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->unsignedBigInteger('amount');
            $table->timestamps();

            $table->unique(['receipt_id', 'order_id']);
            $table->index('order_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_receipt_allocations');
        Schema::dropIfExists('customer_receipts');

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex(['settlement_terms', 'customer_id']);
            $table->dropColumn('settlement_terms');
        });
    }
};

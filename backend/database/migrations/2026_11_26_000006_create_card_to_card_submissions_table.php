<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('card_to_card_submissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('payment_link_id')->constrained('payment_links')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->foreignId('active_payment_link_id')->nullable()->unique()
                ->constrained('payment_links')->nullOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->string('status', 24)->default('pending_review');
            $table->unsignedBigInteger('amount');
            $table->string('currency', 3)->default('IRT');
            $table->string('transfer_reference', 64);
            $table->string('idempotency_key', 128);
            $table->text('receipt_path');
            $table->foreignId('reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('review_reason', 500)->nullable();
            $table->timestamp('submitted_at');
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->unique(['payment_link_id', 'idempotency_key']);
            $table->index(['order_id', 'status']);
            $table->index(['status', 'submitted_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('card_to_card_submissions');
    }
};

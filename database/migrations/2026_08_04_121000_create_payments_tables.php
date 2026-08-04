<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->string('provider', 32)->default('zarinpal');
            $table->string('status', 16)->default('pending');
            $table->unsignedBigInteger('amount');
            $table->string('currency', 3)->default('IRT');
            $table->string('authority', 64)->nullable()->unique();
            $table->string('ref_id', 64)->nullable();
            $table->string('card_pan', 32)->nullable();
            $table->string('return_url', 2048)->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('failed_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index(['order_id', 'created_at']);
            $table->index(['customer_id', 'created_at']);
            $table->index(['status', 'created_at']);
        });

        Schema::create('payment_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->string('attempt_type', 16);
            $table->unsignedSmallInteger('provider_status_code')->nullable();
            $table->string('provider_ref', 64)->nullable();
            $table->boolean('success')->default(false);
            $table->string('error_message', 500)->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('created_at');

            $table->index(['payment_id', 'created_at']);
        });

        Schema::create('payment_webhook_events', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 32);
            $table->string('event_id', 191)->nullable()->unique();
            $table->json('payload');
            $table->timestamp('processed_at')->nullable();
            $table->timestamp('created_at');

            $table->index(['provider', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_webhook_events');
        Schema::dropIfExists('payment_attempts');
        Schema::dropIfExists('payments');
    }
};

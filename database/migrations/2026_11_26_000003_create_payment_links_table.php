<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_links', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->unsignedBigInteger('active_order_id')->nullable()->unique();
            $table->string('token_hash', 64)->unique();
            $table->text('token_encrypted')->nullable();
            $table->string('status', 24)->default('active');
            $table->unsignedBigInteger('payable_amount');
            $table->unsignedBigInteger('invoice_amount_snapshot');
            $table->string('currency', 3)->default('IRT');
            $table->string('note', 500)->nullable();
            $table->timestamp('expires_at');
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('disabled_at')->nullable();
            $table->string('disabled_reason', 500)->nullable();
            $table->timestamp('sms_sent_at')->nullable();
            $table->unsignedTinyInteger('sms_count')->default(0);
            $table->timestamps();

            $table->index(['order_id', 'created_at']);
            $table->index(['status', 'expires_at']);
        });

        Schema::table('payments', function (Blueprint $table): void {
            $table->foreignId('payment_link_id')->nullable()->after('order_id')
                ->constrained('payment_links')->nullOnDelete();
        });

        Schema::create('payment_link_sms_messages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('payment_link_id')->constrained('payment_links')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('normalized_phone', 20);
            $table->string('body', 500)->nullable();
            $table->string('status', 16)->default('pending');
            $table->string('provider_message_id', 64)->nullable();
            $table->decimal('cost', 10, 2)->nullable();
            $table->string('failure_reason', 500)->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['payment_link_id', 'status']);
            $table->index(['order_id', 'created_at']);
            $table->index('provider_message_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_link_sms_messages');

        Schema::table('payments', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('payment_link_id');
        });

        Schema::dropIfExists('payment_links');
    }
};

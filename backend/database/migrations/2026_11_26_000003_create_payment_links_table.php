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

        Schema::table('sms_messages', function (Blueprint $table): void {
            $table->foreignId('payment_link_id')->nullable()->after('order_id')
                ->constrained('payment_links')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('sms_messages', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('payment_link_id');
        });

        Schema::table('payments', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('payment_link_id');
        });

        Schema::dropIfExists('payment_links');
    }
};

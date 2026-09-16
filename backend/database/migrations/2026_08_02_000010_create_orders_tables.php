<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_channels', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 32)->unique();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->foreignId('sales_channel_id')->constrained('sales_channels')->restrictOnDelete();
            $table->string('status', 16);
            $table->string('order_type', 16);
            $table->string('payment_method', 16);
            $table->unsignedBigInteger('subtotal');
            $table->unsignedBigInteger('discount_amount')->default(0);
            $table->unsignedBigInteger('tax_amount')->default(0);
            $table->unsignedBigInteger('delivery_fee')->default(0);
            $table->unsignedBigInteger('total_amount');
            $table->foreignId('coupon_id')->nullable()->constrained('coupons')->nullOnDelete();
            $table->string('coupon_code', 64)->nullable();
            $table->json('delivery_address_snapshot');
            $table->foreignId('customer_address_id')->nullable()->constrained('customer_addresses')->nullOnDelete();
            $table->date('delivery_date')->nullable();
            $table->string('delivery_slot_id', 64)->nullable();
            $table->text('notes')->nullable();
            $table->unsignedInteger('accepted_terms_version');
            $table->foreignId('accepted_terms_document_id')->nullable()->constrained('legal_documents')->nullOnDelete();
            $table->string('accepted_terms_hash', 64);
            $table->timestamp('accepted_terms_at');
            $table->string('accepted_terms_ip', 45)->nullable();
            $table->text('accepted_terms_user_agent')->nullable();
            $table->uuid('quote_token')->nullable();
            $table->unsignedTinyInteger('feedback_rating')->nullable();
            $table->string('feedback_comment', 2000)->nullable();
            $table->timestamp('feedback_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancel_reason', 500)->nullable();
            $table->timestamp('estimated_ready_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['customer_id', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->index(['order_type', 'delivery_date']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('menu_item_id')->nullable()->constrained('menu_items')->nullOnDelete();
            $table->string('name');
            $table->string('unit', 16)->default('portion');
            $table->unsignedBigInteger('unit_price');
            $table->decimal('quantity', 12, 3);
            $table->unsignedBigInteger('line_subtotal');
            $table->unsignedBigInteger('tax_amount')->default(0);
            $table->unsignedBigInteger('discount_amount')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('order_item_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_item_id')->constrained('order_items')->cascadeOnDelete();
            $table->foreignId('menu_item_option_id')->nullable()->constrained('menu_item_options')->nullOnDelete();
            $table->foreignId('menu_item_option_value_id')->nullable()->constrained('menu_item_option_values')->nullOnDelete();
            $table->string('option_key', 64);
            $table->string('option_name');
            $table->string('value_name');
            $table->bigInteger('price_delta')->default(0);
            $table->unsignedInteger('quantity')->default(1);
            $table->timestamps();
        });

        Schema::create('order_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('from_status', 16)->nullable();
            $table->string('to_status', 16);
            $table->string('reason', 500)->nullable();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->json('meta')->nullable();
            $table->timestamp('created_at');

            $table->index(['order_id', 'created_at']);
        });

        Schema::create('coupon_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained('coupons')->restrictOnDelete();
            $table->foreignId('order_id')->unique()->constrained('orders')->restrictOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->string('code_snapshot', 64);
            $table->unsignedBigInteger('discount_amount');
            $table->string('status', 16)->default('applied');
            $table->uuid('idempotency_key')->nullable()->unique();
            $table->timestamp('created_at');
            $table->timestamp('released_at')->nullable();

            $table->index(['coupon_id', 'customer_id']);
            $table->index(['coupon_id', 'status']);
        });

        Schema::table('customer_consents', function (Blueprint $table) {
            $table->foreign('order_id')->references('id')->on('orders')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('customer_consents', function (Blueprint $table) {
            $table->dropForeign(['order_id']);
        });

        Schema::dropIfExists('coupon_redemptions');
        Schema::dropIfExists('order_status_history');
        Schema::dropIfExists('order_item_options');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('sales_channels');
    }
};

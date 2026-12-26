<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('coupons', function (Blueprint $table) {
            $table->unsignedBigInteger('customer_id')->nullable()->after('code');
            $table->string('source', 32)->nullable()->after('refund_behavior');
            $table->unsignedBigInteger('source_order_id')->nullable()->after('source');

            $table->index(['source', 'customer_id']);
            $table->index('source_order_id');
        });

        Schema::table('sms_messages', function (Blueprint $table) {
            $table->unsignedBigInteger('coupon_id')->nullable()->after('order_id');
            $table->unique('coupon_id');
        });

        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('coupons', function (Blueprint $table) {
                $table->foreign('customer_id')->references('id')->on('customers')->nullOnDelete();
                $table->foreign('source_order_id')->references('id')->on('orders')->nullOnDelete();
            });

            Schema::table('sms_messages', function (Blueprint $table) {
                $table->foreign('coupon_id')->references('id')->on('coupons')->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('sms_messages', function (Blueprint $table) {
                $table->dropForeign(['coupon_id']);
            });

            Schema::table('coupons', function (Blueprint $table) {
                $table->dropForeign(['customer_id']);
                $table->dropForeign(['source_order_id']);
            });
        }

        Schema::table('sms_messages', function (Blueprint $table) {
            $table->dropUnique(['coupon_id']);
            $table->dropColumn('coupon_id');
        });

        Schema::table('coupons', function (Blueprint $table) {
            $table->dropIndex(['source', 'customer_id']);
            $table->dropIndex(['source_order_id']);
            $table->dropColumn(['customer_id', 'source', 'source_order_id']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sms_messages', function (Blueprint $table) {
            $table->unsignedBigInteger('order_id')->nullable()->after('customer_id');
            $table->unique('order_id');
            if (Schema::getConnection()->getDriverName() !== 'sqlite') {
                $table->foreign('order_id')->references('id')->on('orders')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('sms_messages', function (Blueprint $table) {
            $table->dropUnique(['order_id']);
            if (Schema::getConnection()->getDriverName() !== 'sqlite') {
                $table->dropForeign(['order_id']);
            }
            $table->dropColumn('order_id');
        });
    }
};

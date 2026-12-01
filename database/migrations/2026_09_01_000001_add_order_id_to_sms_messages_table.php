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
        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            // Keep FK removal in its own DDL statement: MySQL may use the
            // unique order_id index to support this foreign key.
            Schema::table('sms_messages', function (Blueprint $table): void {
                $table->dropForeign(['order_id']);
            });
        }

        Schema::table('sms_messages', function (Blueprint $table): void {
            $table->dropUnique(['order_id']);
            $table->dropColumn('order_id');
        });
    }
};

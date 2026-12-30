<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->string('delivery_type', 16)->nullable()->after('delivery_slot_id');
            $table->string('packaging_type', 16)->nullable()->after('delivery_type');
            $table->unsignedBigInteger('packaging_fee')->nullable()->after('packaging_type');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn(['delivery_type', 'packaging_type', 'packaging_fee']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_settings', function (Blueprint $table) {
            $table->id();
            $table->string('store_name');
            $table->string('phone', 32)->nullable();
            $table->string('address')->nullable();
            $table->string('working_hours')->nullable();
            $table->boolean('is_open')->default(true);
            $table->boolean('online_ordering_enabled')->default(true);
            $table->boolean('tax_enabled')->default(false);
            $table->unsignedInteger('tax_percent')->default(0);
            $table->unsignedBigInteger('delivery_fee')->default(0);
            $table->boolean('free_delivery_enabled')->default(true);
            $table->unsignedBigInteger('free_delivery_minimum_subtotal')->default(450000);
            $table->string('service_area_mode', 32)->default('unrestricted');
            $table->json('service_areas')->nullable();
            $table->string('display_money_unit', 16)->default('toman');
            $table->unsignedInteger('daily_capacity')->nullable();
            $table->boolean('preorder_enabled')->default(true);
            $table->unsignedInteger('preorder_horizon_days')->default(3);
            $table->json('preorder_slots')->nullable();
            $table->json('preorder_cutoffs')->nullable();
            $table->json('preorder_capacities')->nullable();
            $table->string('status_message')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_settings');
    }
};

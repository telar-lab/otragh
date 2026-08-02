<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('type', 32);
            $table->unsignedBigInteger('value');
            $table->unsignedBigInteger('minimum_subtotal')->nullable();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->string('stacking_policy', 32)->default('exclusive');
            $table->string('cancellation_behavior', 32)->default('release_on_cancel');
            $table->string('refund_behavior', 32)->default('restore_eligibility');
            $table->unsignedInteger('max_redemptions')->nullable();
            $table->unsignedInteger('max_redemptions_per_customer')->nullable();
            $table->json('allowed_category_ids')->nullable();
            $table->json('allowed_menu_item_ids')->nullable();
            $table->json('allowed_customer_segments')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            $table->index('archived_at');
            $table->index(['is_active', 'starts_at', 'ends_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupons');
    }
};

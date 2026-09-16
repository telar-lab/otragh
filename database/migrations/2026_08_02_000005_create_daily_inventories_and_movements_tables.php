<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_inventories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('menu_item_id')->constrained('menu_items')->restrictOnDelete();
            $table->date('business_date');
            $table->decimal('opening_quantity', 12, 3)->default(0);
            $table->decimal('reserved_quantity', 12, 3)->default(0);
            $table->decimal('sold_quantity', 12, 3)->default(0);
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->unique(['menu_item_id', 'business_date']);
            $table->index('business_date');
        });

        Schema::create('inventory_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('menu_item_id')->constrained('menu_items')->restrictOnDelete();
            $table->foreignId('daily_inventory_id')->nullable()->constrained('daily_inventories')->nullOnDelete();
            $table->string('type', 32);
            $table->decimal('quantity_delta', 12, 3);
            $table->string('reason')->nullable();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->uuid('idempotency_key')->nullable()->unique();
            $table->json('meta')->nullable();
            $table->timestamp('created_at');

            $table->index(['menu_item_id', 'created_at']);
            $table->index(['daily_inventory_id', 'created_at']);
            $table->index('type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('daily_inventories');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('menu_category_id')->constrained('menu_categories')->restrictOnDelete();
            $table->foreignId('media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('name');
            $table->string('slug', 96)->unique();
            $table->text('description')->nullable();
            $table->unsignedBigInteger('price');
            $table->string('unit', 16)->default('portion');
            $table->boolean('is_available')->default(true);
            $table->boolean('is_featured')->default(false);
            $table->boolean('tracks_daily_stock')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->unsignedInteger('version')->default(1);
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            $table->index(['menu_category_id', 'is_available', 'sort_order']);
            $table->index(['is_featured', 'is_available']);
            $table->index('archived_at');
            $table->index('media_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_items');
    }
};

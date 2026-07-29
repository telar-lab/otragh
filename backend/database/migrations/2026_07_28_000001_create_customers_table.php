<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('normalized_phone', 20)->unique();
            $table->string('membership_code', 32)->unique();
            $table->string('customer_code', 32)->unique();
            $table->string('name');
            $table->date('birth_date')->nullable();
            $table->boolean('created_by_admin')->default(false);
            $table->timestamp('claimed_at')->nullable();
            $table->unsignedInteger('total_orders')->default(0);
            $table->unsignedBigInteger('total_spent')->default(0);
            $table->unsignedInteger('version')->default(1);
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            $table->index('archived_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};

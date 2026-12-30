<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table): void {
            $table->foreignId('business_id')
                ->nullable()
                ->after('id')
                ->constrained('businesses')
                ->restrictOnDelete();
            $table->index(['business_id', 'id'], 'customers_business_id_id_index');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->foreignId('business_id')
                ->nullable()
                ->after('id')
                ->constrained('businesses')
                ->restrictOnDelete();
            $table->index(['business_id', 'created_at', 'id'], 'orders_business_created_id_index');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropForeign(['business_id']);
            $table->dropIndex('orders_business_created_id_index');
            $table->dropColumn('business_id');
        });

        Schema::table('customers', function (Blueprint $table): void {
            $table->dropForeign(['business_id']);
            $table->dropIndex('customers_business_id_id_index');
            $table->dropColumn('business_id');
        });
    }
};

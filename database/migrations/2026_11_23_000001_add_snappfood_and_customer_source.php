<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->boolean('is_snappfood')->default(false)->after('payment_method');
            $table->index('is_snappfood');
        });

        Schema::table('customers', function (Blueprint $table): void {
            $table->string('customer_source', 20)->nullable()->after('notes');
            $table->index('customer_source');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex(['is_snappfood']);
            $table->dropColumn('is_snappfood');
        });

        Schema::table('customers', function (Blueprint $table): void {
            $table->dropIndex(['customer_source']);
            $table->dropColumn('customer_source');
        });
    }
};

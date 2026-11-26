<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('customers')
            ->whereNull('customer_source')
            ->update(['customer_source' => 'direct']);

        Schema::table('customers', function (Blueprint $table): void {
            $table->string('customer_source', 20)->default('direct')->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table): void {
            $table->string('customer_source', 20)->nullable()->default(null)->change();
        });
    }
};

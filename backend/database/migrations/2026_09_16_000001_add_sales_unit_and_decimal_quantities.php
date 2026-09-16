<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('menu_items', 'unit')) {
            Schema::table('menu_items', function (Blueprint $table): void {
                $table->string('unit', 16)->default('portion')->after('price');
            });
        }

        if (Schema::getConnection()->getDriverName() !== 'mysql') {
            return;
        }

        DB::statement('ALTER TABLE `daily_inventories` MODIFY `opening_quantity` DECIMAL(12,3) UNSIGNED NOT NULL DEFAULT 0');
        DB::statement('ALTER TABLE `daily_inventories` MODIFY `reserved_quantity` DECIMAL(12,3) UNSIGNED NOT NULL DEFAULT 0');
        DB::statement('ALTER TABLE `daily_inventories` MODIFY `sold_quantity` DECIMAL(12,3) UNSIGNED NOT NULL DEFAULT 0');
        DB::statement('ALTER TABLE `inventory_movements` MODIFY `quantity_delta` DECIMAL(12,3) NOT NULL');
        DB::statement('ALTER TABLE `order_items` MODIFY `quantity` DECIMAL(12,3) UNSIGNED NOT NULL');
    }

    public function down(): void
    {
        if (Schema::hasColumn('menu_items', 'unit')) {
            Schema::table('menu_items', function (Blueprint $table): void {
                $table->dropColumn('unit');
            });
        }

        if (Schema::getConnection()->getDriverName() !== 'mysql') {
            return;
        }

        DB::statement('ALTER TABLE `daily_inventories` MODIFY `opening_quantity` INT UNSIGNED NOT NULL DEFAULT 0');
        DB::statement('ALTER TABLE `daily_inventories` MODIFY `reserved_quantity` INT UNSIGNED NOT NULL DEFAULT 0');
        DB::statement('ALTER TABLE `daily_inventories` MODIFY `sold_quantity` INT UNSIGNED NOT NULL DEFAULT 0');
        DB::statement('ALTER TABLE `inventory_movements` MODIFY `quantity_delta` INT NOT NULL');
        DB::statement('ALTER TABLE `order_items` MODIFY `quantity` INT UNSIGNED NOT NULL');
    }
};

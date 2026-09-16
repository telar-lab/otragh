<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('order_items', 'unit')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->string('unit', 16)->default('portion')->after('name');
            });
        }

        if (! Schema::hasColumn('menu_items', 'unit')) {
            return;
        }

        if (Schema::getConnection()->getDriverName() === 'mysql') {
            DB::statement('UPDATE `order_items` INNER JOIN `menu_items` ON `order_items`.`menu_item_id` = `menu_items`.`id` SET `order_items`.`unit` = `menu_items`.`unit`');

            return;
        }

        foreach (DB::table('order_items')->whereNotNull('menu_item_id')->get(['id', 'menu_item_id']) as $row) {
            $unit = DB::table('menu_items')->where('id', $row->menu_item_id)->value('unit');
            if (is_string($unit) && $unit !== '') {
                DB::table('order_items')->where('id', $row->id)->update(['unit' => $unit]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('order_items', 'unit')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->dropColumn('unit');
            });
        }
    }
};

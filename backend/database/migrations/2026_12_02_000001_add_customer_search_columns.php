<?php

use App\Support\CustomerSearchNormalizer;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table): void {
            $table->string('search_name', 255)->nullable()->index();
            $table->string('search_phone', 20)->nullable()->index();
            $table->string('search_codes', 128)->nullable()->index();
        });

        DB::table('customers')
            ->select(['id', 'name', 'normalized_phone', 'membership_code', 'customer_code'])
            ->orderBy('id')
            ->chunkById(500, function ($customers): void {
                foreach ($customers as $customer) {
                    DB::table('customers')->where('id', $customer->id)->update([
                        'search_name' => mb_substr(CustomerSearchNormalizer::text($customer->name), 0, 255),
                        'search_phone' => mb_substr(CustomerSearchNormalizer::phone($customer->normalized_phone), 0, 20),
                        'search_codes' => mb_substr(
                            CustomerSearchNormalizer::codes($customer->membership_code, $customer->customer_code),
                            0,
                            128,
                        ),
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table): void {
            $table->dropIndex(['search_name']);
            $table->dropIndex(['search_phone']);
            $table->dropIndex(['search_codes']);
            $table->dropColumn(['search_name', 'search_phone', 'search_codes']);
        });
    }
};

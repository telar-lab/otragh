<?php

use App\Support\SequentialIdentifiers;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->boolean('customer_code_is_manual')->default(false)->after('customer_code');
        });

        foreach (DB::table('customers')->select('id', 'customer_code')->orderBy('id')->get() as $row) {
            $code = (string) $row->customer_code;
            if ($code !== '' && ctype_digit($code) && (int) $code < SequentialIdentifiers::FIRST_AUTO_CUSTOMER) {
                DB::table('customers')->where('id', $row->id)->update(['customer_code_is_manual' => true]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn('customer_code_is_manual');
        });
    }
};

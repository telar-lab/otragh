<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_consents', function (Blueprint $table): void {
            $table->string('withdrawal_source', 32)->nullable()->after('withdrawn_at');
            $table->string('withdrawal_ip_address', 45)->nullable()->after('withdrawal_source');
            $table->text('withdrawal_user_agent')->nullable()->after('withdrawal_ip_address');
        });
    }

    public function down(): void
    {
        Schema::table('customer_consents', function (Blueprint $table): void {
            $table->dropColumn([
                'withdrawal_source',
                'withdrawal_ip_address',
                'withdrawal_user_agent',
            ]);
        });
    }
};

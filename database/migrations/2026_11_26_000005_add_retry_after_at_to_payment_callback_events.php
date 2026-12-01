<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_callback_events', function (Blueprint $table): void {
            if (! Schema::hasColumn('payment_callback_events', 'retry_after_at')) {
                $table->timestamp('retry_after_at')->nullable()->after('processing_started_at');
                $table->index(['status', 'retry_after_at']);
            }
        });
    }

    public function down(): void
    {
        Schema::table('payment_callback_events', function (Blueprint $table): void {
            if (Schema::hasColumn('payment_callback_events', 'retry_after_at')) {
                $table->dropIndex(['status', 'retry_after_at']);
                $table->dropColumn('retry_after_at');
            }
        });
    }
};

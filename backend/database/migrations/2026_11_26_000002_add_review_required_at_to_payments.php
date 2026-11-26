<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('payments', 'review_required_at')) {
            Schema::table('payments', function (Blueprint $table): void {
                $table->timestamp('review_required_at')->nullable()->after('last_rechecked_at');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('payments', 'review_required_at')) {
            Schema::table('payments', function (Blueprint $table): void {
                $table->dropColumn('review_required_at');
            });
        }
    }
};

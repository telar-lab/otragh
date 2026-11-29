<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('idempotency_keys', function (Blueprint $table): void {
            // Frontend keys may include an action prefix plus a UUID (for example,
            // "pos-<UUID>" or "edit-ord-<UUID>"), so UUID's fixed 36 chars are insufficient.
            $table->string('key', 128)->change();
        });
    }

    public function down(): void
    {
        // Never truncate or silently invalidate existing idempotency keys on rollback.
        if (DB::table('idempotency_keys')->whereRaw('LENGTH(`key`) > 36')->exists()) {
            throw new RuntimeException(
                'Cannot roll back idempotency key width: values longer than 36 characters exist.'
            );
        }

        Schema::table('idempotency_keys', function (Blueprint $table): void {
            $table->string('key', 36)->change();
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('business_role_audits', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('business_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('business_membership_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('target_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('staff_role_id')->nullable()->constrained('staff_roles')->nullOnDelete();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 32);
            $table->string('business_code_snapshot', 64);
            $table->string('role_key_snapshot', 64);
            $table->text('reason');
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['business_id', 'created_at'], 'business_role_audits_business_created_idx');
            $table->index(['target_user_id', 'created_at'], 'business_role_audits_target_created_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_role_audits');
    }
};

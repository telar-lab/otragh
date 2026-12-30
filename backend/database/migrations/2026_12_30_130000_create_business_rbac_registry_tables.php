<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('businesses', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 160);
            $table->string('code', 64)->unique();
            $table->string('status', 16)->default('active');
            $table->timestamps();
        });

        Schema::create('business_memberships', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('business_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('status', 16)->default('invited');
            $table->timestamp('activated_at')->nullable();
            $table->timestamp('suspended_at')->nullable();
            $table->timestamps();
            $table->unique(['business_id', 'user_id']);
            $table->index(['user_id', 'status']);
        });

        Schema::create('staff_roles', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 64)->unique();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->boolean('is_system')->default(true);
            $table->timestamps();
        });

        Schema::create('permissions', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 128)->unique();
            $table->string('group', 64);
            $table->string('description', 255);
            $table->timestamps();
            $table->index('group');
        });

        Schema::create('role_permissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_role_id')->constrained('staff_roles')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['staff_role_id', 'permission_id']);
        });

        Schema::create('business_membership_roles', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('business_membership_id')->constrained('business_memberships')->cascadeOnDelete();
            $table->foreignId('staff_role_id')->constrained('staff_roles')->restrictOnDelete();
            $table->timestamps();
            $table->unique(['business_membership_id', 'staff_role_id'], 'bm_role_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_membership_roles');
        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('staff_roles');
        Schema::dropIfExists('business_memberships');
        Schema::dropIfExists('businesses');
    }
};

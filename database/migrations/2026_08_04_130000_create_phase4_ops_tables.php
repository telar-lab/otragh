<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('register_shifts', function (Blueprint $table) {
            $table->id();
            $table->string('register_identifier', 64);
            $table->foreignId('opened_by_user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('closed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 16)->default('open');
            $table->unsignedBigInteger('opening_cash');
            $table->unsignedBigInteger('expected_cash')->nullable();
            $table->unsignedBigInteger('counted_cash')->nullable();
            $table->bigInteger('variance')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index(['status', 'opened_at']);
            $table->index(['register_identifier', 'opened_at']);
        });

        Schema::create('z_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('register_shift_id')->constrained('register_shifts')->cascadeOnDelete();
            $table->unsignedBigInteger('orders_count')->default(0);
            $table->unsignedBigInteger('gross_sales')->default(0);
            $table->unsignedBigInteger('discounts')->default(0);
            $table->unsignedBigInteger('refunds')->default(0);
            $table->unsignedBigInteger('net_sales')->default(0);
            $table->unsignedBigInteger('cash_sales')->default(0);
            $table->unsignedBigInteger('pos_sales')->default(0);
            $table->unsignedBigInteger('online_sales')->default(0);
            $table->json('payload')->nullable();
            $table->timestamps();

            $table->unique('register_shift_id');
        });

        Schema::create('report_exports', function (Blueprint $table) {
            $table->id();
            $table->string('report_type', 32);
            $table->string('format', 8);
            $table->string('status', 16)->default('queued');
            $table->json('filters')->nullable();
            $table->string('disk_path')->nullable();
            $table->string('error_message', 500)->nullable();
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });

        Schema::create('retention_policies', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('orders_years')->default(10);
            $table->unsignedInteger('payments_years')->default(10);
            $table->unsignedInteger('audit_logs_years')->default(10);
            $table->unsignedInteger('sms_messages_years')->default(2);
            $table->unsignedInteger('otp_days')->default(90);
            $table->boolean('legal_hold')->default(false);
            $table->timestamp('last_cleanup_at')->nullable();
            $table->string('last_cleanup_summary', 1000)->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('retention_policies');
        Schema::dropIfExists('report_exports');
        Schema::dropIfExists('z_reports');
        Schema::dropIfExists('register_shifts');
    }
};

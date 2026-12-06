<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('club_settings', function (Blueprint $table): void {
            $table->id();
            $table->boolean('is_enabled')->default(false);
            $table->boolean('welcome_offer_enabled')->default(true);
            $table->boolean('birthday_offer_enabled')->default(true);
            $table->unsignedInteger('birthday_reminder_days_before')->default(2);
            $table->boolean('referral_enabled')->default(true);
            $table->unsignedInteger('referral_max_per_customer')->default(20);
            $table->string('referral_qualify_on', 16)->default('completed');
            $table->boolean('review_request_enabled')->default(true);
            $table->unsignedInteger('review_request_delay_minutes')->default(60);
            $table->string('google_review_url', 512)->nullable();
            $table->unsignedTinyInteger('google_min_stars_for_redirect')->default(4);
            $table->boolean('menu_assistant_enabled')->default(true);
            $table->string('menu_assistant_mode', 16)->default('rules');
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
        });

        Schema::create('club_offers', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 32)->unique();
            $table->string('title', 120);
            $table->string('description', 255)->nullable();
            $table->string('type', 32);
            $table->unsignedBigInteger('value')->default(0);
            $table->unsignedBigInteger('min_subtotal')->nullable();
            $table->unsignedInteger('expires_days')->default(7);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
        });

        $now = now();
        DB::table('club_offers')->insert([
            ['slug' => 'welcome', 'title' => 'هدیه خوش‌آمد', 'description' => 'تخفیف اولین سفارش پس از عضویت در باشگاه', 'type' => 'percent', 'value' => 10, 'min_subtotal' => 200000, 'expires_days' => 7, 'is_active' => true, 'version' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'birthday', 'title' => 'هدیه تولد', 'description' => 'تخفیف ویژه هفته تولد', 'type' => 'percent', 'value' => 15, 'min_subtotal' => 200000, 'expires_days' => 14, 'is_active' => true, 'version' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'referral_referrer', 'title' => 'پاداش معرف', 'description' => 'تخفیف برای دوستی که دیگری را معرفی کرده', 'type' => 'percent', 'value' => 10, 'min_subtotal' => 200000, 'expires_days' => 30, 'is_active' => true, 'version' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'referral_referee', 'title' => 'پاداش دوست', 'description' => 'تخفیف برای دوست معرفی‌شده', 'type' => 'percent', 'value' => 10, 'min_subtotal' => 200000, 'expires_days' => 30, 'is_active' => true, 'version' => 1, 'created_at' => $now, 'updated_at' => $now],
        ]);

        Schema::create('club_qr_codes', function (Blueprint $table): void {
            $table->id();
            $table->string('token', 40)->unique();
            $table->string('label', 80);
            $table->string('kind', 16)->default('table');
            $table->string('table_number', 16)->nullable();
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index('is_active');
        });

        Schema::create('club_visits', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('club_qr_code_id')->nullable()->constrained('club_qr_codes')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('source', 16)->default('direct');
            $table->string('landing_token', 40)->nullable();
            $table->string('ip_hash', 64)->nullable();
            $table->string('user_agent_hash', 64)->nullable();
            $table->timestamp('enrolled_at')->nullable();
            $table->foreignId('first_order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->timestamps();

            $table->index(['customer_id', 'created_at']);
            $table->index(['club_qr_code_id', 'created_at']);
        });

        Schema::create('club_vouchers', function (Blueprint $table): void {
            $table->id();
            $table->string('public_code', 40)->unique();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('club_offer_id')->nullable()->constrained('club_offers')->nullOnDelete();
            $table->foreignId('coupon_id')->nullable()->constrained('coupons')->nullOnDelete();
            $table->string('source', 16);
            $table->string('status', 16)->default('issued');
            $table->timestamp('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->foreignId('used_order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('issued_reason', 255)->nullable();
            $table->timestamps();

            $table->index(['customer_id', 'status']);
            $table->index(['expires_at', 'status']);
        });

        Schema::create('club_referrals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('referrer_customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('referee_customer_id')->unique()->constrained('customers')->cascadeOnDelete();
            $table->string('referee_phone_hash', 64)->unique();
            $table->string('status', 16)->default('pending');
            $table->foreignId('qualified_order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->timestamp('qualified_at')->nullable();
            $table->string('rejected_reason', 255)->nullable();
            $table->foreignId('referrer_voucher_id')->nullable()->constrained('club_vouchers')->nullOnDelete();
            $table->foreignId('referee_voucher_id')->nullable()->constrained('club_vouchers')->nullOnDelete();
            $table->timestamps();

            $table->index(['referrer_customer_id', 'status']);
        });

        Schema::create('club_review_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained('orders')->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('token', 40)->unique();
            $table->string('status', 16)->default('scheduled');
            $table->unsignedTinyInteger('rating')->nullable();
            $table->text('comment')->nullable();
            $table->timestamp('redirected_to_google_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('answered_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'sent_at']);
        });

        Schema::table('customers', function (Blueprint $table): void {
            $table->string('referral_token', 32)->nullable()->unique();
            $table->timestamp('sms_marketing_consent_at')->nullable();
            $table->timestamp('sms_marketing_opt_out_at')->nullable();
            $table->string('sms_marketing_consent_source', 32)->nullable();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->foreignId('club_qr_code_id')->nullable()->constrained('club_qr_codes')->nullOnDelete();
            $table->string('club_source', 16)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('club_qr_code_id');
            $table->dropColumn('club_source');
        });

        Schema::table('customers', function (Blueprint $table): void {
            $table->dropUnique(['referral_token']);
            $table->dropColumn([
                'referral_token',
                'sms_marketing_consent_at',
                'sms_marketing_opt_out_at',
                'sms_marketing_consent_source',
            ]);
        });

        Schema::dropIfExists('club_review_requests');
        Schema::dropIfExists('club_referrals');
        Schema::dropIfExists('club_vouchers');
        Schema::dropIfExists('club_visits');
        Schema::dropIfExists('club_qr_codes');
        Schema::dropIfExists('club_offers');
        Schema::dropIfExists('club_settings');
    }
};

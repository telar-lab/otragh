<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('marketing_templates', function (Blueprint $table) {
            $table->id();
            $table->string('title', 120);
            $table->text('message');
            $table->string('mode', 16)->default('coupon');
            $table->string('discount_type', 16)->nullable();
            $table->unsignedInteger('discount_value')->nullable();
            $table->unsignedSmallInteger('valid_days')->nullable();
            $table->string('segment', 32)->nullable();
            $table->boolean('is_builtin')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['is_builtin', 'sort_order']);
        });

        $this->seedBuiltInTemplates();
    }

    public function down(): void
    {
        Schema::dropIfExists('marketing_templates');
    }

    private function seedBuiltInTemplates(): void
    {
        $now = now('UTC');

        $rows = [
            [
                'title' => 'روز مادر',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، به مناسبت روز مادر\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 15,
                'valid_days' => 10,
                'segment' => 'all',
                'sort_order' => 10,
            ],
            [
                'title' => 'روز زن',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، روز زن مبارک\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 15,
                'valid_days' => 10,
                'segment' => 'all',
                'sort_order' => 20,
            ],
            [
                'title' => 'شب یلدا',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، شب یلدا مبارک\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 15,
                'valid_days' => 10,
                'segment' => 'all',
                'sort_order' => 30,
            ],
            [
                'title' => 'عید نوروز',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، سال نو مبارک\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 15,
                'valid_days' => 15,
                'segment' => 'all',
                'sort_order' => 40,
            ],
            [
                'title' => 'تولد مشتری',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، تولدت مبارک\nکد تخفیف {کد} به مناسبت تولدت فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 20,
                'valid_days' => 7,
                'segment' => 'birthday_today',
                'sort_order' => 50,
            ],
            [
                'title' => 'آفر آخر هفته',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، آخر هفته‌تان را با مرغ بریان اتراق عطرآگین کنید\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 15,
                'valid_days' => 5,
                'segment' => 'all',
                'sort_order' => 60,
            ],
            [
                'title' => 'بازگشت مشتری',
                'message' => "مرغ بریان اتراق\n{نام} عزیز، دلمان برایتان تنگ شده است\nکد تخفیف {کد} به پاس همراهی قبلی شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید",
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 20,
                'valid_days' => 14,
                'segment' => 'churn',
                'sort_order' => 70,
            ],
            [
                'title' => 'تبریک تولد',
                'message' => "مرغ بریان اتراق\n{عنوان_نام} عزیز، تولدت مبارک!\nاز طرف تیم اتراق برایت آرزوی سلامتی و شادی داریم.\nمنتظر حضور گرمت هستیم.",
                'mode' => 'sms',
                'discount_type' => null,
                'discount_value' => null,
                'valid_days' => null,
                'segment' => 'birthday_today',
                'sort_order' => 80,
            ],
        ];

        DB::table('marketing_templates')->insert(array_map(
            static fn (array $row): array => [
                ...$row,
                'is_builtin' => true,
                'created_by_user_id' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            $rows,
        ));
    }
};

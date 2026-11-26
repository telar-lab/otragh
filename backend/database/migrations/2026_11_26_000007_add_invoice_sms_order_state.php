<?php

use App\Exceptions\InvoiceSmsHistoryRollbackBlocked;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->string('invoice_sms_status', 16)->nullable()->after('is_snappfood');
            $table->timestamp('invoice_sms_sent_at')->nullable()->after('invoice_sms_status');
            $table->unsignedInteger('invoice_sms_count')->default(0)->after('invoice_sms_sent_at');
        });

        // Preserve the existing one-row history before allowing one row per
        // operator-initiated attempt. Provider acceptance (sent/delivered) is
        // the only state counted as a successful submission.
        DB::table('sms_messages')
            ->whereNotNull('order_id')
            ->orderBy('id')
            ->chunkById(500, function ($messages): void {
                foreach ($messages as $message) {
                    $successful = in_array($message->status, ['sent', 'delivered'], true);

                    DB::table('orders')
                        ->where('id', $message->order_id)
                        ->update([
                            'invoice_sms_status' => $successful ? 'sent' : ($message->status === 'failed' ? 'failed' : null),
                            'invoice_sms_sent_at' => $successful ? $message->sent_at : null,
                            'invoice_sms_count' => $successful ? 1 : 0,
                        ]);
                }
            });

        Schema::table('sms_messages', function (Blueprint $table): void {
            $table->dropForeign(['order_id']);
        });

        if (DB::connection()->getDriverName() !== 'sqlite') {
            Schema::table('sms_messages', function (Blueprint $table): void {
                $table->dropForeign(['order_id']);
                $table->dropUnique('sms_messages_order_id_unique');
                $table->index('order_id');
                $table->foreign('order_id')->references('id')->on('orders')->nullOnDelete();
            });
        } else {
            Schema::table('sms_messages', function (Blueprint $table): void {
                $table->dropUnique('sms_messages_order_id_unique');
                $table->index('order_id');
            });
        }

        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('sms_messages', function (Blueprint $table): void {
                $table->foreign('order_id')->references('id')->on('orders')->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        $duplicatesExist = DB::table('sms_messages')
            ->select('order_id')
            ->whereNotNull('order_id')
            ->groupBy('order_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($duplicatesExist) {
            throw new InvoiceSmsHistoryRollbackBlocked(
                'Cannot restore unique sms_messages.order_id while multiple invoice SMS attempts exist. Preserve history and resolve the rollback plan before retrying.',
            );
        }

        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('sms_messages', function (Blueprint $table): void {
                $table->dropForeign(['order_id']);
            });
        }

        if (DB::connection()->getDriverName() !== 'sqlite') {
            Schema::table('sms_messages', function (Blueprint $table): void {
                // The foreign key currently uses the non-unique order_id index.
                // Remove it before replacing that index with the original unique key.
                $table->dropForeign(['order_id']);
                $table->dropIndex('sms_messages_order_id_index');
                $table->unique('order_id');
                $table->foreign('order_id')->references('id')->on('orders')->nullOnDelete();
            });
        } else {
            Schema::table('sms_messages', function (Blueprint $table): void {
                $table->dropIndex('sms_messages_order_id_index');
                $table->unique('order_id');
            });
        }

        Schema::table('sms_messages', function (Blueprint $table): void {
            $table->foreign('order_id')->references('id')->on('orders')->nullOnDelete();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn([
                'invoice_sms_status',
                'invoice_sms_sent_at',
                'invoice_sms_count',
            ]);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('legal_documents', function (Blueprint $table) {
            $table->id();
            $table->string('type', 32);
            $table->unsignedInteger('version');
            $table->string('title');
            $table->longText('body');
            $table->string('status', 16)->default('draft');
            $table->string('content_hash', 64)->nullable();
            $table->timestamp('effective_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->unsignedInteger('edit_version')->default(1);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('published_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['type', 'version']);
            $table->index(['type', 'status']);
            $table->index('published_at');
        });

        Schema::create('customer_consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('legal_document_id')->nullable()->constrained('legal_documents')->nullOnDelete();
            $table->string('document_type', 32);
            $table->unsignedInteger('document_version');
            $table->string('content_hash', 64);
            $table->timestamp('accepted_at');
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->string('source', 32);
            $table->timestamp('withdrawn_at')->nullable();
            $table->unsignedBigInteger('order_id')->nullable();
            $table->timestamps();

            $table->index(['customer_id', 'document_type']);
            $table->index('order_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_consents');
        Schema::dropIfExists('legal_documents');
    }
};

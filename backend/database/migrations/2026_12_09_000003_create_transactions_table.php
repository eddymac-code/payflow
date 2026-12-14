<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('transactions', function (Blueprint $t) {
            $t->id();
            $t->string('reference')->unique();                       // PF-XXXXXXXX (ours)
            $t->foreignId('merchant_id')->constrained()->cascadeOnDelete();
            $t->string('customer_phone');                            // 2547XXXXXXXX
            $t->decimal('amount', 12, 2);
            $t->string('description');
            $t->string('payment_method')->default('mpesa');
            $t->string('status')->default('pending');
            $t->string('checkout_request_id')->nullable()->unique(); // gateway's ID (callback lookup key)
            $t->string('merchant_request_id')->nullable();
            $t->string('mpesa_receipt')->nullable();
            $t->string('failure_reason')->nullable();
            $t->timestamp('completed_at')->nullable();
            $t->timestamps();
            $t->index(['merchant_id', 'status']);
        });

        // Audit trail of every callback received, including duplicates.
        Schema::create('callback_logs', function (Blueprint $t) {
            $t->id();
            $t->string('checkout_request_id')->nullable()->index();
            $t->integer('result_code')->nullable();
            $t->boolean('was_duplicate')->default(false);
            $t->string('note')->nullable();
            $t->json('payload');
            $t->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('callback_logs');
        Schema::dropIfExists('transactions');
    }
};

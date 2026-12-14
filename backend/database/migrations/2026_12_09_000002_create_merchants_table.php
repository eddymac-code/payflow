<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('merchants', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('business_name');
            $t->string('business_type');                 // government | private
            $t->string('email');
            $t->string('phone');
            $t->string('kra_pin')->nullable();
            $t->string('registration_number')->nullable();
            $t->string('kyc_status')->default('not_submitted'); // not_submitted|pending|approved|rejected
            $t->string('kyc_rejection_reason')->nullable();
            $t->timestamp('kyc_submitted_at')->nullable();
            $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('merchants'); }
};

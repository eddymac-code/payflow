<?php
namespace Tests\Feature;

use App\Enums\TransactionStatus;
use App\Models\CallbackLog;
use App\Models\Merchant;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CallbackIdempotencyTest extends TestCase
{
    use RefreshDatabase;

    private function pendingTx(float $amount = 2500): Transaction
    {
        $u = User::create(['name' => 'T', 'email' => 't@t.test', 'password' => 'password', 'role' => 'merchant']);
        $m = Merchant::create(['user_id' => $u->id, 'business_name' => 'T', 'business_type' => 'private', 'email' => 't@t.test',
            'phone' => '0712345678', 'kyc_status' => 'approved']);
        return Transaction::create(['reference' => 'PF-TEST0001', 'merchant_id' => $m->id, 'customer_phone' => '254712345678',
            'amount' => $amount, 'description' => 'x', 'checkout_request_id' => 'ws_CO_1', 'merchant_request_id' => 'm1']);
    }

    private function payload(float $amount = 2500, int $code = 0): array
    {
        $cb = ['MerchantRequestID' => 'm1', 'CheckoutRequestID' => 'ws_CO_1', 'ResultCode' => $code, 'ResultDesc' => 'x'];
        if ($code === 0) {
            $cb['CallbackMetadata']['Item'] = [['Name' => 'Amount', 'Value' => $amount], ['Name' => 'MpesaReceiptNumber', 'Value' => 'SABC123XYZ']];
        }
        return ['Body' => ['stkCallback' => $cb]];
    }

    public function test_successful_callback_marks_transaction_successful(): void
    {
        $tx = $this->pendingTx();
        $this->postJson('/api/callbacks/mpesa', $this->payload())->assertOk()->assertJson(['ResultCode' => 0]);

        $tx->refresh();
        $this->assertSame(TransactionStatus::Successful, $tx->status);
        $this->assertSame('SABC123XYZ', $tx->mpesa_receipt);
    }

    public function test_duplicate_callback_is_ignored_and_logged(): void
    {
        $tx = $this->pendingTx();
        $this->postJson('/api/callbacks/mpesa', $this->payload())->assertOk();
        $this->postJson('/api/callbacks/mpesa', $this->payload(code: 1032))->assertOk(); // late conflicting replay

        $this->assertSame(TransactionStatus::Successful, $tx->refresh()->status);
        $this->assertSame(1, CallbackLog::where('was_duplicate', true)->count());
    }

    public function test_amount_mismatch_fails_the_transaction(): void
    {
        $tx = $this->pendingTx(2500);
        $this->postJson('/api/callbacks/mpesa', $this->payload(100))->assertOk();
        $this->assertSame(TransactionStatus::Failed, $tx->refresh()->status);
    }

    public function test_unknown_checkout_id_is_acked_without_changes(): void
    {
        $tx = $this->pendingTx();
        $p = $this->payload();
        $p['Body']['stkCallback']['CheckoutRequestID'] = 'nope';
        $this->postJson('/api/callbacks/mpesa', $p)->assertOk();
        $this->assertSame(TransactionStatus::Pending, $tx->refresh()->status);
    }
}

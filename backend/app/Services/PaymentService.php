<?php
namespace App\Services;

use App\Enums\TransactionStatus;
use App\Models\Merchant;
use App\Models\Transaction;
use Illuminate\Support\Str;
use Throwable;

class PaymentService
{
    public function __construct(private PaymentGateway $gateway) {}

    public function initiate(Merchant $merchant, string $phone, string|float $amount, string $description): Transaction
    {
        // 1. Persist a PENDING transaction first, so we always have a record even if the gateway fails.
        $tx = Transaction::create([
            'reference' => 'PF-' . strtoupper(Str::random(8)),
            'merchant_id' => $merchant->id,
            'customer_phone' => $phone,
            'amount' => $amount,
            'description' => $description,
            'status' => TransactionStatus::Pending,
        ]);

        // 2. Ask the gateway to push the prompt to the customer's phone.
        try {
            $res = $this->gateway->stkPush($tx);
            $tx->update([
                'checkout_request_id' => $res['CheckoutRequestID'],
                'merchant_request_id' => $res['MerchantRequestID'],
            ]);
        } catch (Throwable $e) {
            $tx->update(['status' => TransactionStatus::Failed, 'failure_reason' => 'Gateway error: ' . $e->getMessage()]);
        }

        // 3. Final status arrives asynchronously via the callback (MpesaCallbackProcessor).
        return $tx->refresh();
    }
}

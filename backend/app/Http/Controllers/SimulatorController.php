<?php
namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Services\MpesaCallbackProcessor;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Plays the role of "the customer's phone + Safaricom": the UI calls this when the user taps
 * Enter PIN / Cancel on the fake prompt. It builds a Daraja-shaped callback and feeds it to the
 * SAME processor the public webhook uses.
 */
class SimulatorController extends Controller
{
    private const OUTCOMES = [
        'success' => [0, 'The service request is processed successfully.'],
        'cancelled' => [1032, 'Request cancelled by user'],
        'insufficient_funds' => [1, 'The balance is insufficient for the transaction'],
        'timeout' => [1037, 'DS timeout user cannot be reached'],
    ];

    public function respond(Request $request, MpesaCallbackProcessor $processor)
    {
        $d = $request->validate([
            'checkout_request_id' => 'required|string',
            'outcome' => 'required|in:success,cancelled,insufficient_funds,timeout',
            'replay' => 'sometimes|boolean',   // send the callback twice to demo idempotency
        ]);

        $merchant = $request->user()->merchant;
        $tx = Transaction::where('merchant_id', $merchant?->id)->where('checkout_request_id', $d['checkout_request_id'])->firstOrFail();

        [$code, $desc] = self::OUTCOMES[$d['outcome']];
        $stk = [
            'MerchantRequestID' => $tx->merchant_request_id,
            'CheckoutRequestID' => $tx->checkout_request_id,
            'ResultCode' => $code,
            'ResultDesc' => $desc,
        ];
        if ($code === 0) {
            $stk['CallbackMetadata']['Item'] = [
                ['Name' => 'Amount', 'Value' => (float) $tx->amount],
                ['Name' => 'MpesaReceiptNumber', 'Value' => 'S' . strtoupper(Str::random(9))],
                ['Name' => 'PhoneNumber', 'Value' => (int) $tx->customer_phone],
            ];
        }
        $payload = ['Body' => ['stkCallback' => $stk]];

        $result = $processor->process($payload);
        if ($request->boolean('replay')) {
            $result = $processor->process($payload); // duplicate delivery
        }

        return ['callback' => $result, 'transaction' => $tx->refresh()];
    }
}

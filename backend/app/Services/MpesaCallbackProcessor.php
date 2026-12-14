<?php
namespace App\Services;

use App\Enums\TransactionStatus;
use App\Models\CallbackLog;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;

/**
 * Handles Daraja-shaped STK callbacks.
 *  - Validates the checkout request id against a known transaction
 *  - Row-locks the transaction so concurrent duplicates can't both apply
 *  - Idempotent: only a PENDING transaction can change state; replays are logged and ignored
 *  - Verifies the paid amount matches the requested amount
 */
class MpesaCallbackProcessor
{
    public function process(array $payload): array
    {
        $cb = data_get($payload, 'Body.stkCallback');
        $checkoutId = data_get($cb, 'CheckoutRequestID');

        if (! $checkoutId) {
            CallbackLog::create(['payload' => $payload, 'note' => 'Malformed payload']);
            return ['ResultCode' => 1, 'ResultDesc' => 'Malformed payload', 'duplicate' => false];
        }

        $resultCode = (int) data_get($cb, 'ResultCode');

        return DB::transaction(function () use ($payload, $cb, $checkoutId, $resultCode) {
            $tx = Transaction::where('checkout_request_id', $checkoutId)->lockForUpdate()->first();

            if (! $tx) {
                CallbackLog::create(['checkout_request_id' => $checkoutId, 'result_code' => $resultCode,
                    'payload' => $payload, 'note' => 'Unknown checkout request id']);
                return ['ResultCode' => 0, 'ResultDesc' => 'Accepted', 'duplicate' => false];
            }

            if ($tx->status !== TransactionStatus::Pending) {
                CallbackLog::create(['checkout_request_id' => $checkoutId, 'result_code' => $resultCode,
                    'payload' => $payload, 'was_duplicate' => true, 'note' => "Ignored: already {$tx->status->value}"]);
                return ['ResultCode' => 0, 'ResultDesc' => 'Accepted', 'duplicate' => true];
            }

            if ($resultCode === 0) {
                $meta = collect(data_get($cb, 'CallbackMetadata.Item', []))->pluck('Value', 'Name');
                if ((float) $meta->get('Amount') !== (float) $tx->amount) {
                    $tx->update(['status' => TransactionStatus::Failed, 'completed_at' => now(),
                        'failure_reason' => 'Amount mismatch: expected ' . $tx->amount . ', got ' . $meta->get('Amount')]);
                } else {
                    $tx->update(['status' => TransactionStatus::Successful, 'completed_at' => now(),
                        'mpesa_receipt' => $meta->get('MpesaReceiptNumber')]);
                }
            } else {
                $tx->update(['status' => TransactionStatus::Failed, 'completed_at' => now(),
                    'failure_reason' => data_get($cb, 'ResultDesc', 'Payment failed')]);
            }

            CallbackLog::create(['checkout_request_id' => $checkoutId, 'result_code' => $resultCode,
                'payload' => $payload, 'note' => 'Applied']);

            return ['ResultCode' => 0, 'ResultDesc' => 'Accepted', 'duplicate' => false];
        });
    }
}

<?php
namespace App\Services;

use App\Models\Transaction;
use Illuminate\Support\Str;

/**
 * SIMULATOR. This is NOT the Safaricom Daraja API.
 * It mimics the shape of an STK Push response so the real gateway can be swapped in
 * by writing a DarajaGateway that implements PaymentGateway.
 */
class SimulatedMpesaGateway implements PaymentGateway
{
    public function stkPush(Transaction $tx): array
    {
        return [
            'MerchantRequestID' => Str::uuid()->toString(),
            'CheckoutRequestID' => 'ws_CO_' . now()->format('dmYHis') . random_int(100000, 999999),
            'ResponseCode' => '0',
            'ResponseDescription' => 'Success. Request accepted for processing',
            'CustomerMessage' => 'Success. Request accepted for processing',
        ];
    }
}

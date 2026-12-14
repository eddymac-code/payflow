<?php
namespace App\Services;

use App\Models\Transaction;

interface PaymentGateway
{
    /** Returns a Daraja-style response: MerchantRequestID, CheckoutRequestID, ResponseCode, CustomerMessage */
    public function stkPush(Transaction $tx): array;
}

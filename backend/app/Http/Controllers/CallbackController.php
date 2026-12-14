<?php
namespace App\Http\Controllers;

use App\Services\MpesaCallbackProcessor;
use Illuminate\Http\Request;

/** Public webhook endpoint (Daraja-shaped). Always ACKs so the sender doesn't retry forever. */
class CallbackController extends Controller
{
    public function mpesa(Request $request, MpesaCallbackProcessor $processor)
    {
        $r = $processor->process($request->all());
        return ['ResultCode' => $r['ResultCode'], 'ResultDesc' => $r['ResultDesc']];
    }
}

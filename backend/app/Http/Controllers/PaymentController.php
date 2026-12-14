<?php
namespace App\Http\Controllers;

use App\Enums\TransactionStatus;
use App\Models\Transaction;
use App\Services\PaymentService;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private PaymentService $payments) {}

    private function merchant(Request $r)
    {
        $m = $r->user()->merchant;
        abort_unless($m, 403, 'Merchant account required.');
        return $m;
    }

    public function store(Request $request)
    {
        $merchant = $this->merchant($request);
        abort_unless($merchant->kyc_status === 'approved', 403, 'Your KYC must be approved before you can collect payments.');

        $d = $request->validate([
            'phone' => ['required', 'regex:/^(?:\+?254|0)[17]\d{8}$/'],
            'amount' => 'required|numeric|min:1|max:150000',
            'description' => 'required|string|max:100',
        ]);
        $phone = '254' . substr(preg_replace('/\D/', '', $d['phone']), -9);

        return response()->json($this->payments->initiate($merchant, $phone, $d['amount'], $d['description']), 201);
    }

    public function index(Request $request)
    {
        $m = $this->merchant($request);
        return Transaction::where('merchant_id', $m->id)
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->query('search'), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('reference', 'like', "%$s%")->orWhere('customer_phone', 'like', "%$s%")->orWhere('mpesa_receipt', 'like', "%$s%")))
            ->when($request->query('from'), fn ($q, $d) => $q->whereDate('created_at', '>=', $d))
            ->when($request->query('to'), fn ($q, $d) => $q->whereDate('created_at', '<=', $d))
            ->latest()->paginate(10);
    }

    public function show(Request $request, string $reference)
    {
        $m = $this->merchant($request);
        return Transaction::with('merchant')->where('merchant_id', $m->id)->where('reference', $reference)->firstOrFail();
    }

    public function reverse(Request $request, string $reference)
    {
        $m = $this->merchant($request);
        $tx = Transaction::where('merchant_id', $m->id)->where('reference', $reference)->firstOrFail();
        abort_unless($tx->status === TransactionStatus::Successful, 422, 'Only successful transactions can be reversed.');
        $tx->update(['status' => TransactionStatus::Reversed]);
        return $tx->refresh();
    }

    public function stats(Request $request)
    {
        $m = $this->merchant($request);
        $base = fn () => Transaction::where('merchant_id', $m->id);
        $count = fn (TransactionStatus $s) => $base()->where('status', $s)->count();

        return [
            'total' => $base()->count(),
            'successful' => $count(TransactionStatus::Successful),
            'pending' => $count(TransactionStatus::Pending),
            'failed' => $count(TransactionStatus::Failed),
            'reversed' => $count(TransactionStatus::Reversed),
            'amount_collected' => (float) $base()->where('status', TransactionStatus::Successful)->sum('amount'),
            'recent' => $base()->latest()->limit(5)->get(),
        ];
    }
}

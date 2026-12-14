<?php
namespace App\Http\Controllers;

use App\Models\Merchant;
use Illuminate\Http\Request;

class MerchantController extends Controller
{
    public function submitKyc(Request $request)
    {
        $merchant = $request->user()->merchant;
        abort_unless($merchant, 403);
        abort_if($merchant->kyc_status === 'approved', 422, 'KYC already approved.');

        $d = $request->validate([
            'business_name' => 'required|string|max:150',
            'business_type' => 'required|in:government,private',
            'phone' => ['required', 'regex:/^(?:\+?254|0)[17]\d{8}$/'],
            'kra_pin' => ['required', 'regex:/^[AP]\d{9}[A-Z]$/i'],
            'registration_number' => 'required|string|max:50',
        ]);

        $merchant->update($d + ['kyc_status' => 'pending', 'kyc_rejection_reason' => null, 'kyc_submitted_at' => now()]);
        return $merchant->refresh();
    }

    // ---- admin ----
    public function index(Request $request)
    {
        abort_unless($request->user()->isAdmin(), 403);
        return Merchant::query()
            ->when($request->query('kyc_status'), fn ($q, $s) => $q->where('kyc_status', $s))
            ->latest()->get();
    }

    public function review(Request $request, Merchant $merchant)
    {
        abort_unless($request->user()->isAdmin(), 403);
        $d = $request->validate(['decision' => 'required|in:approve,reject', 'reason' => 'required_if:decision,reject|nullable|string|max:255']);
        abort_unless($merchant->kyc_status === 'pending', 422, 'Only pending KYC submissions can be reviewed.');

        $merchant->update($d['decision'] === 'approve'
            ? ['kyc_status' => 'approved', 'kyc_rejection_reason' => null]
            : ['kyc_status' => 'rejected', 'kyc_rejection_reason' => $d['reason']]);
        return $merchant->refresh();
    }
}

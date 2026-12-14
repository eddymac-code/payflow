<?php
namespace Database\Seeders;

use App\Enums\TransactionStatus;
use App\Models\Merchant;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::create(['name' => 'PayFlow Admin', 'email' => 'admin@payflow.test', 'password' => 'password', 'role' => 'admin']);

        $u = User::create(['name' => 'Wanjiru Kamau', 'email' => 'merchant@payflow.test', 'password' => 'password', 'role' => 'merchant']);
        $m = Merchant::create(['user_id' => $u->id, 'business_name' => 'Mama Mboga Fresh Ltd', 'business_type' => 'private',
            'email' => $u->email, 'phone' => '0712345678', 'kra_pin' => 'P051234567K', 'registration_number' => 'PVT-2024-001',
            'kyc_status' => 'approved', 'kyc_submitted_at' => now()->subDays(3)]);

        foreach ([[1200, 'successful'], [3400, 'successful'], [500, 'failed'], [7800, 'successful'], [250, 'reversed']] as $i => [$amt, $st]) {
            Transaction::create(['reference' => 'PF-' . strtoupper(Str::random(8)), 'merchant_id' => $m->id,
                'customer_phone' => '2547' . random_int(10000000, 99999999), 'amount' => $amt, 'description' => 'Order #' . (1000 + $i),
                'status' => $st, 'checkout_request_id' => 'ws_CO_seed' . $i, 'merchant_request_id' => (string) Str::uuid(),
                'mpesa_receipt' => in_array($st, ['successful', 'reversed']) ? 'S' . strtoupper(Str::random(9)) : null,
                'failure_reason' => $st === 'failed' ? 'Request cancelled by user' : null,
                'completed_at' => now()->subHours($i + 1), 'created_at' => now()->subHours($i + 1)]);
        }

        // A merchant waiting for KYC review, so the admin screen has something to approve
        $u2 = User::create(['name' => 'Otieno Odhiambo', 'email' => 'pending@payflow.test', 'password' => 'password', 'role' => 'merchant']);
        Merchant::create(['user_id' => $u2->id, 'business_name' => 'Kisumu County Water Dept', 'business_type' => 'government',
            'email' => $u2->email, 'phone' => '0722111222', 'kra_pin' => 'P009876543Z', 'registration_number' => 'GOK-0192',
            'kyc_status' => 'pending', 'kyc_submitted_at' => now()->subHour()]);
    }
}

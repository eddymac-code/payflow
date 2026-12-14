<?php
namespace App\Http\Controllers;

use App\Models\Merchant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $d = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'business_name' => 'required|string|max:150',
            'business_type' => ['required', Rule::in(['government', 'private'])],
            'phone' => ['required', 'regex:/^(?:\+?254|0)[17]\d{8}$/'],
        ]);

        $user = DB::transaction(function () use ($d) {
            $user = User::create(['name' => $d['name'], 'email' => $d['email'], 'password' => $d['password'], 'role' => 'merchant']);
            Merchant::create([
                'user_id' => $user->id, 'business_name' => $d['business_name'], 'business_type' => $d['business_type'],
                'email' => $d['email'], 'phone' => $d['phone'],
            ]);
            return $user;
        });

        return response()->json(['token' => $user->createToken('spa')->plainTextToken, 'user' => $user->load('merchant')], 201);
    }

    public function login(Request $request)
    {
        $d = $request->validate(['email' => 'required|email', 'password' => 'required']);
        $user = User::where('email', $d['email'])->first();

        if (! $user || ! Hash::check($d['password'], $user->password)) {
            return response()->json(['message' => 'Invalid email or password.'], 422);
        }
        return ['token' => $user->createToken('spa')->plainTextToken, 'user' => $user->load('merchant')];
    }

    public function me(Request $request) { return $request->user()->load('merchant'); }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->noContent();
    }
}

<?php
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CallbackController;
use App\Http\Controllers\MerchantController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\SimulatorController;
use Illuminate\Support\Facades\Route;

Route::post('auth/register', [AuthController::class, 'register']);
Route::post('auth/login', [AuthController::class, 'login']);

// Public webhook (the gateway calls this, not the browser)
Route::post('callbacks/mpesa', [CallbackController::class, 'mpesa']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::put('merchant/kyc', [MerchantController::class, 'submitKyc']);
    Route::get('admin/merchants', [MerchantController::class, 'index']);
    Route::post('admin/merchants/{merchant}/review', [MerchantController::class, 'review']);

    Route::get('dashboard/stats', [PaymentController::class, 'stats']);
    Route::get('transactions', [PaymentController::class, 'index']);
    Route::post('transactions', [PaymentController::class, 'store']);
    Route::get('transactions/{reference}', [PaymentController::class, 'show']);
    Route::post('transactions/{reference}/reverse', [PaymentController::class, 'reverse']);

    Route::post('simulator/respond', [SimulatorController::class, 'respond']);
});

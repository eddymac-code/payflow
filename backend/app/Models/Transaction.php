<?php
namespace App\Models;

use App\Enums\TransactionStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    protected $guarded = [];
    protected $casts = [
        'status' => TransactionStatus::class,
        'amount' => 'decimal:2',
        'completed_at' => 'datetime',
    ];

    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
}

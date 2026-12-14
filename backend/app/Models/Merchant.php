<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Merchant extends Model
{
    protected $guarded = [];
    protected $casts = ['kyc_submitted_at' => 'datetime'];

    public function transactions(): HasMany { return $this->hasMany(Transaction::class); }
}

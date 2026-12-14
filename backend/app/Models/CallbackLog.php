<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CallbackLog extends Model
{
    protected $guarded = [];
    protected $casts = ['payload' => 'array', 'was_duplicate' => 'boolean'];
}

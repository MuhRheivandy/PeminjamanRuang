<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApprovalLetter extends Model
{
    protected $guarded = [];

    protected $casts = ['snapshot' => 'array', 'issued_at' => 'datetime', 'invalidated_at' => 'datetime'];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}

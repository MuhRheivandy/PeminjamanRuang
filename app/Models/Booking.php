<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    protected $guarded = [];

    protected $casts = ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'consent_at' => 'datetime', 'reviewed_at' => 'datetime', 'cancelled_at' => 'datetime'];

    protected $hidden = ['signature_path', 'logo_path', 'ktm_path'];

    protected $appends = ['display_status'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function room()
    {
        return $this->belongsTo(Room::class);
    }

    public function events()
    {
        return $this->hasMany(BookingEvent::class)->orderBy('created_at');
    }

    public function letter()
    {
        return $this->hasOne(ApprovalLetter::class);
    }

    public function getDisplayStatusAttribute()
    {
        return $this->status === 'approved' && $this->ends_at->isPast() ? 'completed' : $this->status;
    }
}

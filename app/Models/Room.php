<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Room extends Model
{
    protected $fillable = ['building_id', 'name', 'slug', 'room_type', 'capacity', 'location_label', 'description', 'facilities', 'furniture_layout', 'image_path', 'archived_at'];

    protected $casts = ['facilities' => 'array', 'archived_at' => 'datetime'];

    public function building()
    {
        return $this->belongsTo(Building::class);
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    public function getRouteKeyName()
    {
        return 'slug';
    }
}

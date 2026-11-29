<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Building extends Model
{
    protected $fillable = ['name', 'slug', 'description', 'image_path', 'archived_at', 'is_maintenance', 'maintenance_reason'];

    protected $casts = ['archived_at' => 'datetime', 'is_maintenance' => 'boolean'];

    public function rooms()
    {
        return $this->hasMany(Room::class);
    }

    public function getRouteKeyName()
    {
        return 'slug';
    }
}

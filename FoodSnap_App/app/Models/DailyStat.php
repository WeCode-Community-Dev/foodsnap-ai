<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DailyStat extends Model
{
    protected $fillable = [
        'user_id',
        'date',
        'calories',
        'protein',
        'fat',
        'carbohydrates',
    ];
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}

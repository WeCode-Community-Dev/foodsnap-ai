<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoodItem extends Model
{
    protected $fillable = [
        'code',
        'name',
        'calories',
        'protein',
        'fat',
        'carbohydrates',
        'status'
    ];
    public function histories()
    {
        return $this->hasMany(History::class, 'food_item_code', 'code');
    }
}

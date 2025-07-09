<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class History extends Model
{
    protected $fillable = [
        'user_id',
        'food_image_id',
        'food_item_code',
        'detection_type',
        'quantity',
        'count',
        'calories',
        'protein',
        'fat',
        'carbohydrates',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
    
    public function foodImage()
    {
        return $this->belongsTo(FoodImage::class);
    }

    public function foodItem()
    {
        return $this->belongsTo(FoodItem::class, 'food_item_code', 'code');
    }
}

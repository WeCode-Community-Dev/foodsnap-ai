<?php

use App\Enums\DetectionType;
use App\Models\FoodImage;
use App\Models\FoodItem;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('histories', function (Blueprint $table) {
            $table->id();
            $table->foreignIdFor(User::class)
                ->constrained();
            $table->foreignIdFor(FoodImage::class)
                ->constrained();
            $table->foreignUuid('food_item_code')
                ->constrained('food_items', 'code');
            $table->enum('detection_type', [DetectionType::toArray()])
                ->default(DetectionType::AI->value);
            $table->float('quantity', 2);
            $table->smallInteger('count')->default(1);
            $table->float('calories', 2)->default(0);
            $table->float('protein', 2)->default(0);
            $table->float('fat', 2)->default(0);
            $table->float('carbohydrates', 2)->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('histories');
    }
};

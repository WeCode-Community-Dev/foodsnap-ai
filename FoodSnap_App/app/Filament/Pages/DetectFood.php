<?php

namespace App\Filament\Pages;

use App\Enums\DetectionType;
use App\Models\DailyStat;
use App\Models\FoodImage;
use App\Models\FoodItem;
use App\Models\History;
use Exception;
use Filament\Actions\Concerns\InteractsWithActions;
use Illuminate\Support\Number;
use Filament\Actions\Action;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Form;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class DetectFood extends Page
{
    use InteractsWithActions;
    protected static ?string $navigationIcon = 'heroicon-o-magnifying-glass';

    protected static string $view = 'filament.pages.detect-food';

    public $imageData = [];
    public $quantityData = [];
    public $imagePath = null;
    public $detectedFood = null;
    public $detectedFoodCode = null;
    public $quantity = 100;
    public $count = 1;
    public $confidence = null;
    public $doesImageUploaded = false;
    public $showNutritionModal = false;
    public $historyData = [];


    public $foodImageModal = null;


    public function mount(): void
    {
        // $this->doesImageUploaded ? $this->getQuantityForm->fill() : $this->getImageUploadForm->fill();
    }

    /* protected function getFormSchema(): array
    {
        Log::info('Form schema requested', [
            'doesImageUploaded' => $this->doesImageUploaded,
            'quantity' => $this->quantity,
            'count' => $this->count,
        ]);
        return $this->doesImageUploaded ? $this->getQuantityForm() : $this->getImageUploadForm();
    } */

    protected function getForms(): array
    {
        return [
            'getImageUploadForm',
            'getQuantityForm',
        ];
    }

    public function getImageUploadForm(Form $form)
    {
        return $form->schema([
            FileUpload::make('foodImage')
                ->label('Upload Food Image')
                ->required()
                ->image()
                ->maxSize(2048)
                ->directory('food-images')
                ->moveFiles(),
        ])->statePath('imageData');
    }

    public function getQuantityForm(Form $form)
    {
        return $form->schema([
            TextInput::make('quantity')
                ->label('Weight/Quantity (in grams)')
                ->placeholder('100 grams')
                ->numeric()
                ->minValue(1)
                ->default(100)
                ->required(),

            TextInput::make('count')
                ->label('Count (if applicable)')
                ->placeholder('1')
                ->integer()
                ->minValue(1)
                ->default(1)
                ->required()
        ])->statePath('quantityData');
    }

    public function submit()
    {
        $data = $this->getImageUploadForm->getState();

        try {
            $this->foodImageModal = FoodImage::create([
                'user_id' => Auth::id(),
                'file_path' => $data['foodImage'],
            ]);

            $detectedFoodData = $this->detectFood($this->foodImageModal->file_path);

            $this->detectedFood = $detectedFoodData['food_name'];
            $this->detectedFoodCode = $detectedFoodData['food_code'];
            $this->confidence = round($detectedFoodData['confidence'], 2);
            $this->quantity = round($detectedFoodData['weight'], 2) ?? 100;

            if ($this->confidence <= 60) {
                Log::info('Food detection failed', [
                    ...$detectedFoodData,
                    'file_path' => $this->foodImageModal->file_path,
                ]);
                Notification::make()
                    ->title('Food not detected')
                    ->body('We couldn\'t detect any food item. Please try again with another image.')
                    ->danger()
                    ->send();
                return;
            }

            Log::info('Food detection successful', [
                ...$detectedFoodData,
                'file_path' => $this->foodImageModal->file_path,
            ]);

            $this->doesImageUploaded = true;
            $this->imagePath = $this->foodImageModal->file_path;

            return;
        } catch (Exception $e) {
            Log::error('Error during food detection', [
                'error' => $e->getMessage(),
                'file_path' => $data['foodImage'],
            ]);
            Notification::make()
                ->title('Error during food detection')
                ->body('An error occurred while processing the image. Please try again.')
                ->danger()
                ->send();
            return;
        }
    }

    public function resetForm()
    {
        $this->getImageUploadForm->fill();
        $this->doesImageUploaded = false;
        $this->showNutritionModal = false;
        $this->foodImageModal = null;
        $this->imagePath = null;
        $this->detectedFood = null;
        $this->detectedFoodCode = null;
        $this->confidence = 0;
        $this->quantity = 100;
        $this->count = 1;
        $this->imageData = [];
        $this->quantityData = [];
    }

    public function calculateNutrition()
    {
        $data = $this->getQuantityForm->getState();
        $this->quantity = $data['quantity'];
        $this->count = $data['count'];

        $FoodItem = Cache::remember("food_item_{$this->detectedFoodCode}", 60, function () {
            return FoodItem::where('code', $this->detectedFoodCode)->first();
        });
        
        if (!$FoodItem) {
            Log::error('Food item not found', ['food_code' => $this->detectedFoodCode]);
            Notification::make()
                ->title('Food item not found')
                ->body('The detected food item does not exist in our database.')
                ->danger()
                ->send();
            return;
        }

        $this->historyData = [
            'user_id' => Auth::id(),
            'food_image_id' => $this->foodImageModal->id,
            'food_item_code' => $this->detectedFoodCode,
            'detection_type' => DetectionType::AI->value,
            'quantity' => $data['quantity'],
            'count' => $data['count'],
            'confidence' => $this->confidence ?? null,
            'calories' => round($FoodItem->calories * ($data['quantity']) * $data['count'], 2),
            'protein' => round($FoodItem->protein * ($data['quantity']) * $data['count'], 2),
            'carbohydrates' => round($FoodItem->carbohydrates * ($data['quantity']) * $data['count'], 2),
            'fat' => round($FoodItem->fat * ($data['quantity']) * $data['count'], 2),
        ];

        $this->showNutritionModal = true;
    }
    

    public function addToHistory()
    {
        $data = $this->historyData;
        try {
            DB::transaction(function () use ($data) {
                History::create($data);

                $DailyStats = DailyStat::firstOrCreate(
                    ['user_id' => $data['user_id'], 'date' => now()->format('Y-m-d')],
                    ['calories' => $data['calories'], 'protein' => $data['protein'], 'carbohydrates' => $data['carbohydrates'], 'fat' => $data['fat']]
                );

                if (!$DailyStats->wasRecentlyCreated) {
                    $DailyStats->update([
                        'calories' => round($DailyStats->calories + $data['calories'], 2),
                        'protein' => round($DailyStats->protein + $data['protein'], 2),
                        'carbohydrates' => round($DailyStats->carbohydrates + $data['carbohydrates'], 2),
                        'fat' => round($DailyStats->fat + $data['fat'], 2),
                    ]);
                }
            });

            Notification::make()
                ->title('Added')
                ->body('The food item has been added to your history.')
                ->success()
                ->send();

            return redirect()->route('filament.user.resources.histories.index');

        } catch (Exception $e) {
            Log::error('Error adding to history', ['error' => $e->getMessage()]);
            Notification::make()
                ->title('Error')
                ->body('An error occurred while adding the food item to your history.')
                ->danger()
                ->send();
        }
    }

    protected function detectFood($file_path)
    {
        $response = Http::attach('foodImage', file_get_contents(Storage::path($file_path)), basename($file_path))
                        ->post(env('FOOD_DETECTION_API_URL'));

        if ($response->failed()) {
            Log::error('Food detection failed', ['status' => $response->status(), 'response' => $response->body()]);
        }
        
        return $response->json();
    }
}

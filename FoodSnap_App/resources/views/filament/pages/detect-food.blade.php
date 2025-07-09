<x-filament-panels::page>
    <style>
        #result,
        #nutrientResult {
            width: 100%;
            max-width: 400px;
            margin-bottom: 24px;
        }

        #result {
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        .detected-food-card {
            display: flex;
            align-items: center;
            background: #f8fafc;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.07);
            padding: 16px 20px;
            margin-bottom: 18px;
            gap: 16px;
        }

        .food-icon img {
            border-radius: 8px;
            background: #fff;
            border: 1px solid #e5e7eb;
        }

        .food-info {
            flex: 1;
        }

        .food-name {
            font-size: 1.2em;
            font-weight: 600;
            color: #22223b;
            display: block;
            margin-bottom: 6px;
        }

        .confidence-bar-container {
            background: #e5e7eb;
            border-radius: 6px;
            height: 10px;
            width: 100%;
            margin-bottom: 4px;
            overflow: hidden;
        }

        .confidence-bar {
            height: 100%;
            background: linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%);
            width: 0%;
            transition: width 0.8s;
        }

        .confidence-text {
            font-size: 0.95em;
            color: #64748b;
        }
    </style>
    @if (!$doesImageUploaded)
        <form wire:submit.prevent="submit">
            {{ $this->getImageUploadForm }}

            <br>
            <div class="flex justify-center">
                <x-filament::button type="submit" size="lg" icon="heroicon-o-magnifying-glass" icon-position="before"
                    wire:target="submit" wire:loading.attr="disabled" wire:loading.class="opacity-70">
                    <span wire:loading.remove wire:target="submit">
                        Detect Food
                    </span>
                    <span wire:loading wire:target="submit">
                        Detecting...
                    </span>
                </x-filament::button>
            </div>
        </form>
    @else
        <form wire:submit.prevent="calculateNutrition">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div class="flex items-center justify-center">
                    <img src="{{ Storage::url($imagePath) }}" alt="Food Image"
                    class="h-64 w-64 object-cover mb-4 rounded-lg shadow-lg" width="256" height="256">
                </div>
                <div class="flex flex-col sm:justify-center">
                    <div class="flex justify-between align-items items-center mb-2">
                        <span class="font-bold text-lg">{{ $detectedFood }}</span>
                        <span class="confidence-text">{{ $confidence }}%</span>
                    </div>
                    <div class="confidence-bar-container">
                        <div id="confidenceBar" class="confidence-bar" style="width: {{ $confidence }}%;"></div>
                    </div>
                    <span class="text-sm text-gray-800 dark:text-gray-200 mt-2">Estimated weight : {{ $quantity }} grams</span>
                    <div class="text-xs text-gray-500">
                        This is an AI-based estimate with ±131.78 g margin of error.
                    </div>
                    <div class="pt-4">
                        {{ 
                            $this->getQuantityForm->fill([
                                'quantity' => $quantity,
                                'count' => $count,
                            ]) 
                        }}
                    </div>
                    <div class="pt-4 text-xs text-gray-500">
                        Caution: Estimated weights and food detection may not always be accurate. Please verify before use.
                    </div>
                </div>
            </div>
            <div class="flex gap-3 items-center justify-center" style="margin-top: 1.5rem;">
                <x-filament::button wire:click="calculateNutrition" size="lg" icon="heroicon-o-calculator" icon-position="before"
                    class="mt-4" wire:target="calculateNutrition" wire:loading.attr="disabled" wire:loading.class="opacity-70">
                    <span wire:loading.remove wire:target="calculateNutrition">
                        Calculate Nutrients
                    </span>
                    <span wire:loading wire:target="calculateNutrition">
                        Calculating...
                    </span>
                </x-filament::button>
                <x-filament::button wire:click="resetForm" color="gray" size="lg" icon="heroicon-o-arrow-path" icon-position="before"
                    class="mt-4" wire:target="resetForm" wire:loading.attr="disabled" wire:loading.class="opacity-70">
                    <span wire:loading.remove wire:target="resetForm">
                        Retake Image
                    </span>
                    <span wire:loading wire:target="resetForm">
                        Resetting...
                    </span>
                </x-filament::button>
            </div>
        </form>
    @endif

    @if ($showNutritionModal) 

        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-white/50">
            <div style="margin: 0 1rem;" class="bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white w-full max-w-md p-6 rounded-lg shadow-lg">
                <h2 class="text-primary text-xl font-bold mb-4">Nutrition Information</h2>
                {{-- <p class="text-gray-600">This is the modal content. You can place any HTML here.</p> --}}

                <div class="mb-4">
                    {{-- <img src="{{ Storage::url($imagePath) }}" alt="Nutrition" class="w-full h-32 object-cover mb-4 rounded-lg shadow-lg"> --}}
                    <div class="flex items-center gap-3">
                        <span class="text-lg font-semibold text-gray-800">{{ $detectedFood }}</span>
                    </div>
                    {{-- <div class="mb-2 text-xs text-gray-500">
                        <span>Estimated weight is {{ $quantity }} grams.</span>
                    </div> --}}

                    <div class="rounded-lg border border-gray-800 dark:border-gray-200 shadow-sm p-4">
                        <div class="flex justify-between py-1 border-b border-gray-900 dark:border-gray-100">
                            <span class="font-medium">Total weight</span>
                            <span class="">{{ Number::format($historyData['quantity'] * $historyData['count'], 2) }} g</span>
                        </div>
                        <div class="flex justify-between py-1 border-b border-gray-900 dark:border-gray-100">
                            <span class="font-medium">Calories</span>
                            <span class="">{{ Number::format($historyData['calories'], 2) ?? '--' }} cal</span>
                        </div>
                        <div class="flex justify-between py-1 border-b border-gray-900 dark:border-gray-100">
                            <span class="font-medium">Protein</span>
                            <span class="">{{ Number::format($historyData['protein'], 2) ?? '--' }} g</span>
                        </div>
                        <div class="flex justify-between py-1 border-b border-gray-900 dark:border-gray-100">
                            <span class="font-medium">Carbs</span>
                            <span class="">{{ Number::format($historyData['carbohydrates'], 2) ?? '--' }} g</span>
                        </div>
                        <div class="flex justify-between py-1">
                            <span class="font-medium">Fat</span>
                            <span class="">{{ Number::format($historyData['fat'], 2) ?? '--' }} g</span>
                        </div>
                    </div>
                    {{-- <div class="mt-3 text-xs text-gray-500">
                        <span>* Values are based on 100g.</span>
                    </div> --}}
                </div>



                <div class="mt-6 flex flex-col gap-4">
                    <x-filament::button wire:click="addToHistory" size="lg" icon="heroicon-o-document-plus" icon-position="before"
                        class="mt-4" wire:target="addToHistory" wire:loading.attr="disabled" wire:loading.class="opacity-70">
                        <span wire:loading.remove wire:target="addToHistory">
                            Add to History
                        </span>
                        <span wire:loading wire:target="addToHistory">
                            Adding...
                        </span>
                    </x-filament::button>
                    <x-filament::button wire:click="$set('showNutritionModal', false)" color="gray" size="lg"
                        class="mt-4" wire:loading.attr="disabled" wire:loading.class="opacity-70">
                        Close
                    </x-filament::button>
                </div>
            </div>
        </div>

    @endif

</x-filament-panels::page>
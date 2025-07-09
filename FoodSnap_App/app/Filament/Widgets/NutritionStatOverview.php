<?php

namespace App\Filament\Widgets;

use App\Models\DailyStat;
use Filament\Support\Enums\IconPosition;
use Filament\Widgets\StatsOverviewWidget as BaseWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Number;

class NutritionStatOverview extends BaseWidget
{
    protected ?string $heading = 'Daily Nutrition';

    protected ?string $description = 'An overview of your daily nutrition intake.';

    protected function getStats(): array
    {
        $DailyStat = DailyStat::where('user_id', Auth::id())
            ->whereDate('date', today())
            ->first();

        return [
            Stat::make('', Number::format($DailyStat->calories ?? 0, 2) . ' cal')
                ->description('Calories')
                ->descriptionIcon('heroicon-o-fire', IconPosition::Before)
                ->extraAttributes([
                    'class' => 'align-bottom', 
                ])
                ->color('warning'),

            Stat::make('', Number::format($DailyStat->protein ?? 0, 2) . ' g')
                ->description('Proteins')
                ->descriptionIcon('heroicon-o-bolt', IconPosition::Before)
                ->color('success'),

            Stat::make('', Number::format($DailyStat->carbohydrates ?? 0, 2) . ' g')
                ->description('Carbs')
                ->descriptionIcon('heroicon-o-cube', IconPosition::Before)
                ->color('primary'),

            Stat::make('', Number::format($DailyStat->fat ?? 0, 2) . ' g')
                ->description('Fats')
                ->descriptionIcon('heroicon-o-beaker', IconPosition::Before)
                ->color('danger'),
        ];
    }
}

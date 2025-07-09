<?php

namespace App\Filament\Widgets;

use App\Models\DailyStat;
use Filament\Widgets\ChartWidget;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;

class NutritionStatsChart extends ChartWidget
{
    protected static ?string $heading = 'Nutrition Chart';
    public ?string $filter = 'week';


    protected function getData(): array
    {
        $filter = $this->filter;
        $userId = Auth::id(); // or pass a user ID in multi-user dashboards

        $query = DailyStat::query()
            ->where('user_id', $userId);

        // Filter by time range
        match ($filter) {
            'today' => $query->whereDate('date', today()),
            'week' => $query->whereBetween('date', [
                Carbon::now()->startOfWeek(Carbon::SUNDAY),
                Carbon::now()->endOfWeek(Carbon::SUNDAY),
            ]),
            'month' => $query->whereBetween('date', [
                Carbon::now()->startOfMonth(),
                Carbon::now()->endOfMonth()
            ]),
            'year' => $query->whereYear('date', Carbon::now()->year),
            default => $query->whereDate('date', today()),
        };

        $stats = $query->orderBy('date')->get();

        // Group by date and format as labels
        $grouped = $stats->groupBy(fn($item) => Carbon::parse($item->date)->format('Y-m-d'));

        $labels = $grouped->keys();

        $calories = $grouped->map(fn($items) => $items->sum('calories'))->values();
        $protein = $grouped->map(fn($items) => $items->sum('protein'))->values();
        $carbs = $grouped->map(fn($items) => $items->sum('carbohydrates'))->values();
        $fats = $grouped->map(fn($items) => $items->sum('fat'))->values();

        return [
            'labels' => $labels->toArray(),
            'datasets' => [
                [
                    'label' => 'Calories',
                    'data' => $calories->toArray(),
                    'borderColor' => '#F59E0B', // warning
                    'backgroundColor' => 'rgba(245, 158, 11, 0.2)',
                    'fill' => false,
                ],
                [
                    'label' => 'Protein',
                    'data' => $protein->toArray(),
                    'borderColor' => '#10B981', // success
                    'backgroundColor' => 'rgba(16, 185, 129, 0.2)',
                    'fill' => false,
                ],
                [
                    'label' => 'Carbs',
                    'data' => $carbs->toArray(),
                    'borderColor' => '#3B82F6', // primary
                    'backgroundColor' => 'rgba(59, 130, 246, 0.2)',
                    'fill' => false,
                ],
                [
                    'label' => 'Fats',
                    'data' => $fats->toArray(),
                    'borderColor' => '#EF4444', // danger
                    'backgroundColor' => 'rgba(239, 68, 68, 0.2)',
                    'fill' => false,
                ],
            ],
        ];
    }

    protected function getType(): string
    {
        return 'bar';
    }

    public function getColumnSpan(): string
    {
        return 'full';
    }

    protected function getFilters(): ?array
    {
        return [
            'today' => 'Today',
            'week' => 'Last week',
            'month' => 'Last month',
            'year' => 'This year',
        ];
    }
}

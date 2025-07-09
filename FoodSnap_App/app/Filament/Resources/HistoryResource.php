<?php

namespace App\Filament\Resources;

use App\Enums\DetectionType;
use App\Filament\Resources\HistoryResource\Pages;
use App\Filament\Resources\HistoryResource\RelationManagers;
use App\Models\History;
use Carbon\Carbon;
use Filament\Forms;
use Filament\Tables\Grouping\Group;
use Filament\Forms\Form;
use Filament\Resources\Resource;
use Filament\Tables;
use Filament\Tables\Columns\BadgeColumn;
use Filament\Tables\Columns\ImageColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\SoftDeletingScope;

class HistoryResource extends Resource
{
    protected static ?string $model = History::class;

    protected static ?string $navigationLabel = 'History';

    protected static ?string $modelLabel = 'History';

    protected static ?string $navigationIcon = 'heroicon-o-calendar-days';


    public static function form(Form $form): Form
    {
        return $form
            ->schema([
                //
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                ImageColumn::make('foodImage.file_path')
                    ->label('Image')
                    ->size(80)
                    ->rounded(),

                TextColumn::make('foodItem.name')
                    ->label('Food Name'),
                
                BadgeColumn::make('detection_type')
                    ->label('Detected By')
                    ->colors([
                        'primary' => 'AI',
                        'warning' => 'User',
                    ])
                    ->icons([
                        'heroicon-o-cpu-chip' => 'AI',
                        'heroicon-o-user' => 'User',
                    ])
                    ->toggleable(isToggledHiddenByDefault: true),

                TextColumn::make('quantity')
                    ->label('Quantity')
                    ->suffix(' g')
                    ->numeric(),

                TextColumn::make('count')
                    ->label('Count')
                    ->numeric(),

                TextColumn::make('total_weight')
                    ->label('Total Weight')
                    ->getStateUsing(function ($record) {
                        return $record->count * $record->quantity;
                    })
                    ->suffix(' g')
                    ->numeric()
                    ->toggleable(isToggledHiddenByDefault: true),

                TextColumn::make('calories')
                    ->label('Calories')
                    ->suffix(' cal')
                    ->numeric(),
                
                TextColumn::make('protein')
                    ->label('Protein')
                    ->suffix(' g')
                    ->numeric(),

                TextColumn::make('fat')
                    ->label('Fat')
                    ->suffix(' g')
                    ->numeric(),

                TextColumn::make('carbohydrates')
                    ->label('Carbs')
                    ->suffix(' g')
                    ->numeric(),

                TextColumn::make('created_at')
                    ->label('Added On')
                    ->dateTime('M j, h:i A')
                    ->sortable()
                    ->toggleable(),

            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                //
            ])
            ->groups([
                /* Group::make('created_at')
                    ->label('Date')
                    ->date(), */
            ])
            /* ->actions([
                Tables\Actions\EditAction::make(),
            ])
            ->bulkActions([
                Tables\Actions\BulkActionGroup::make([
                    Tables\Actions\DeleteBulkAction::make(),
                ]),
            ]) */;
    }

    public static function getRelations(): array
    {
        return [
            
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListHistories::route('/'),
            // 'create' => Pages\CreateHistory::route('/create'),
            // 'edit' => Pages\EditHistory::route('/{record}/edit'),
        ];
    }
}

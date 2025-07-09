<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class FoodItemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $csv_path = database_path('data/food_data.csv');
        if (!file_exists($csv_path)) {
            $this->command->error("CSV file not found at: {$csv_path}");
            return;
        }

        $csv = array_map('str_getcsv', file($csv_path));
        $header = array_map('trim', array_shift($csv));
        $foodItems = [];

        foreach ($csv as $index => $row) {
            if (count($row) !== count($header)) {
                $this->command->warn("Skipping malformed row at line " . ($index + 2));
                continue;
            }

            $row = array_map('trim', $row);
            $data = array_combine($header, $row);

            $foodItems[] = [
                'code' => $data['Code'],
                'name' => ucwords(strtolower($data['Name'])),
                'calories' => $data['Calories'],
                'protein' => $data['Protein'],
                'carbohydrates' => $data['Carbs'],
                'fat' => $data['Fat'],
                'status' => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        DB::table('food_items')->insert($foodItems);

        $this->command->info("Food Items imported successfully from CSV.");
    }
}

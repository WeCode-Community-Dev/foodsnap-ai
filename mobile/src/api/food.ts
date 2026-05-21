import { api } from "./client";

// Types
export interface FoodItem {
  name: string;
  confidence: number;
  weight_grams: number;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  matched: boolean;
  is_user_corrected: boolean;
  id?: string;
  usda_match?: string | null;
}

export interface AnalysisResult {
  log_id: string;
  image_url: string;
  meal_type: string;
  analyzed_at: string;
  items: FoodItem[];
  totals: {
    calories: number;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
  };
  unmatched_items: string[];
  warnings: string[];
}

export interface FoodLog {
  id: string;
  image_url: string;
  meal_type: string;
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carbs_g: number;
  item_count: number;
  analyzed_at: string;
}

export interface DailyStats {
  date: string;
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carbs_g: number;
  meal_count: number;
}

export interface WeeklyCheckin {
  period: string;
  average_daily_calories: number;
  calorie_goal: number;
  variance: number;
  status: string;
  average_protein_g: number;
  average_fat_g: number;
  average_carbs_g: number;
  days_logged: number;
  days_missed: number;
  insight: string;
}

// API functions
export async function analyzeFood(
  imageUri: string, 
  mealType: string = "unspecified"
): Promise<AnalysisResult> {
  const formData = new FormData();
  
  // Read the image file and create a blob for upload
  const filename = imageUri.split("/").pop() || "photo.jpg";
  
  // React Native FormData expects an object with uri, name, and type for files
  formData.append("image", {
    uri: imageUri,
    name: filename,
    type: "image/jpeg",
  } as any);
  formData.append("meal_type", mealType);
  
  const response = await api.post("/api/analyze", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000, // 60s for analysis (AI + USDA lookup)
  });
  return response.data;
}

export async function getFoodLogs(
  page: number = 1, 
  date?: string
): Promise<{ logs: FoodLog[]; total: number }> {
  const params: any = { page, limit: 20 };
  if (date) params.date = date;
  const response = await api.get("/api/logs", { params });
  return response.data;
}

export async function getFoodLogDetail(logId: string) {
  const response = await api.get(`/api/logs/${logId}`);
  return response.data;
}

export async function correctFoodItem(
  logId: string, 
  itemId: string, 
  correction: { name?: string; weight_grams?: number }
) {
  const response = await api.put(
    `/api/logs/${logId}/items/${itemId}`, 
    correction
  );
  return response.data;
}

export async function deleteFoodLog(logId: string) {
  const response = await api.delete(`/api/logs/${logId}`);
  return response.data;
}

export async function getStats(
  range: "week" | "month" = "week"
): Promise<DailyStats[]> {
  const response = await api.get("/api/stats", { params: { range } });
  return response.data;
}

export async function getWeeklyCheckin(): Promise<WeeklyCheckin> {
  const response = await api.get("/api/stats/checkin");
  return response.data;
}

export async function getUserProfile() {
  const response = await api.get("/api/user/profile");
  return response.data;
}

export async function updateUserProfile(data: any) {
  const response = await api.put("/api/user/profile", data);
  return response.data;
}

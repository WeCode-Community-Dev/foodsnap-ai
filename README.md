# FoodSnap AI 🥗📸

FoodSnap AI is a modern, state-of-the-art, AI-powered health and nutrition tracking application. By combining computer vision and nutrition databases, it enables users to seamlessly analyze food images, log their daily caloric intake, monitor macronutrient distributions, track weekly stats, and calculate personalized dietary goals.

The ecosystem is built in two primary components:
1. **Backend**: A robust, asynchronous FastAPI microservice backed by PostgreSQL, Supabase storage, Google Gemini 1.5 Flash (vision), and the USDA FoodData Central API.
2. **Frontend (Mobile)**: A premium, highly responsive React Native Expo application optimized for seamless user flows, animated alerts, infinite scroll archives, and health analytics dashboards.

---

## 📱 Mobile Architecture & Screens

The mobile application is structured as a tab-based navigation flow using `expo-router`. It features several production-grade views:

### 1. Interactive Calorie Dashboard (`app/(tabs)/index.tsx`)
- **Dynamic Header**: Personalizes greetings based on current local hour alongside local calendar dates.
- **Intake Progress Engine**: Full-width calorie tracker displaying a custom progress indicator (colored green for under-goal, orange for boundary, and red for budget overruns) alongside Today's consumed vs goal calorie metrics.
- **Macros Consolidation**: Embeds a custom `<MacroBar />` aggregating protein, fat, and carb ratios.
- **Today's Log stream**: Displays all meals registered today with time stamps and thumbnails. Tapping any meal directs to the detailed results.
- **Weekly Insight Card**: Connects to the stats checker endpoint, dynamically styling backgrounds (light green, light orange, or light blue) depending on calorie goal statuses.
- **Metrics Stats Bar**: Reflects total daily meals, average weekly calories, and an automatic consecutive logging streak.

### 2. Food Log History Archive (`app/(tabs)/history.tsx`)
- **Interactive Day Filter**: Allows users to filter logs instantly using "All" or a calendar day in the last week.
- **Infinite Lazy Scroll**: Loads 20 historical meals per page using a optimized, debounced `FlatList` component.
- **Long-Press Ejection**: Users can long-press rows to show native alerts and trigger `deleteFoodLog`, safely deleting database items and ejecting them locally.

### 3. Demographics Profile & Settings (`app/(tabs)/profile.tsx`)
- **Demographics Inputs**: Simple metric-aligned row entries for Height (cm), Weight (kg), and Age.
- **Mifflin-St Jeor Targeter**: Calculates TDEE (Total Daily Energy Expenditure) goals automatically from the backend when all demographics are saved.
- **Weight Goal Selector**: Inline goal pill tabs allowing users to toggle targets (`Lose Weight`, `Maintain`, `Gain Muscle`).
- **Activity Descriptor Sheets**: Overlay modal selecting activity thresholds with integrated descriptors.
- **Allergen Sync Chips**: Interactive multi-select chips supporting allergen flags (e.g. Vegetarian, Gluten-Free, Halal) linked with the profile.
- **Logout Trigger**: Cleans active secure stores and logs out.

### 4. Global Animation Toasts (`src/components/Toast.tsx`)
- Application-wide React Context `ToastProvider` and a light hook `useToast()`.
- Renders slide/fade cards absolute-positioned at the top with colored borders indicating `Success` (Green), `Error` (Red), or `Info` (Blue) states.

---

## ⚙️ Backend Architecture

The API microservice coordinates model orchestration and databases:
- **FastAPI**: Handles high-performance asynchronous API endpoints.
- **Google Gemini 1.5 Flash**: Processes uploaded food images, identifies components, estimates weight portions, and formats structured outputs.
- **USDA FoodData Central Cache**: Resolves matching food items from cached repositories or queries USDA indexes to populate precise protein, fat, and carb calculations.
- **PostgreSQL Database**: Stores user demographic states, food log relations, and caching tables.
- **Supabase Storage**: Manages secure CDN hosting for food photographs.

---

## 🛠️ Local Development & Installation

### Prerequisite Environment Variables
Create a `.env` in the `backend/` directory:
```env
DATABASE_URL=postgresql+asyncpg://<user>:<password>@<host>/<db>
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
USDA_API_KEY=your_usda_data_api_key
JWT_SECRET=your_jwt_signing_key
```

Configure `mobile/src/api/config.ts` base URLs:
```typescript
export const API_BASE_URL = __DEV__ 
  ? "http://YOUR_LOCAL_IP:8000"
  : "https://your-production-app.onrender.com";
```

### 1. Launching the Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Launching the Mobile App
Ensure you have the Expo Go app installed on your physical device:
```bash
cd mobile
npm install
npx expo start --tunnel
```
Scan the QR code printed in the terminal using your phone camera.

---

## 🧪 Production Verification

### Type Safety Checks
Verify that all mobile app files compile cleanly:
```bash
cd mobile
npx tsc --noEmit
```

### Android APK Build
Build a lightweight Android APK preview using EAS CLI:
```bash
cd mobile
npm install -g eas-cli
eas build --platform android --profile preview
```

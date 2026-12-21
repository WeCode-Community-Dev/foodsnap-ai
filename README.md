# FoodSnap AI

FoodSnap AI is a web app for estimating what’s in a meal. Upload a food photo to get an estimate of its calories, protein, carbohydrates, and fat, or enter a food name and serving size to look up an estimate by text. Use it to get a quick sense of portion sizes, compare foods, or find ideas for your next meal.

[Try FoodSnap AI](https://foodsnap-ai.netlify.app/)

## What you can do

| Feature | How to use it | What you get |
| --- | --- | --- |
| **Analyze Food** | Upload a meal photo or take one with your camera. | The main food, an estimated portion weight, calories, and macronutrients. Enter a measured weight to recalculate the estimates for your portion. |
| **Search Food** | Enter a food and serving size, such as `Apple` and `100 g`. | Estimated calories, macronutrients, fiber, sugar, and selected vitamins and minerals for that serving. |
| **Diet Plan** | Enter your age, choose a goal, and optionally add a daily protein preference. | General meal and snack ideas tailored to your inputs. |
| **Selfie Check** | Upload or take a selfie. | Feedback on the photo’s lighting, framing, and focus. |

Photo uploads support JPEG, PNG, WebP, HEIC, and HEIF files up to 4 MB. Gemini provides nutrition estimates that can vary with the ingredients, preparation, and portion size.

## How it works

```mermaid
flowchart LR
    A[React app in your browser] -->|Photo or text request| B[Netlify Function]
    B -->|Validated input| C[Google Gemini API]
    C -->|Generated result| B
    B -->|JSON response| A
```

The frontend sends requests to `/api` on the same site. The Netlify Function runs the shared code in `backend/` to validate the input, call Gemini, and prepare the response. The Gemini key stays in the function’s environment. During local development, Vite forwards the same API paths to Express on port `3000`.

## Technologies

| Area | Tools |
| --- | --- |
| Frontend | JavaScript, React, and React Router |
| Styling and icons | Tailwind CSS and Lucide React |
| Build and code checks | Vite and ESLint |
| Backend | Node.js, Netlify Functions in production, and Express for local development |
| AI | Google Gemini API using `gemini-3.5-flash-lite` by default |
| Hosting | Netlify |

## Run locally

Use Node.js 22.12 or later. Create `backend/.env` from [the example file](backend/.env.example) if you need a local copy, then set `GOOGLE_GEMINI_API_KEY`. [Create a key in Google AI Studio](https://aistudio.google.com/apikey)

In a terminal at the repository root, install the dependencies and start the backend.

```sh
npm ci
npm --prefix backend ci
npm --prefix backend start
```

In a second terminal at the repository root, start the frontend and open the URL Vite prints.

```sh
npm run dev
```

## Deploy to Netlify

1. Connect the Git repository and select the branch to deploy. Keep the project base at the repository root so Netlify loads [netlify.toml](netlify.toml), which sets Node.js 22, runs `npm run build`, publishes `dist`, and configures the API routes.
2. Under **Project configuration → Environment variables**, set `GOOGLE_GEMINI_API_KEY` for **Production**. Mark it as secret and make it available to **Functions**. [Netlify function environment variables](https://docs.netlify.com/build/functions/environment-variables/)
3. Deploy the site. Once Netlify publishes it, open `/api/status` and check for `{"status":"ok"}`. Search for **Apple, 100 g** to verify the Gemini connection.

Set `GEMINI_MODEL` on the server to override the default with another Gemini model that supports images and structured output. For a standalone Express deployment, use `backend` as the service root, set `FRONTEND_URL` to the frontend origin, and set `VITE_API_BASE_URL` in the frontend build to the Express service URL.

## API routes

| Method and path | Purpose |
| --- | --- |
| `GET /api/status` | Checks whether the API is running. |
| `POST /api/analyze-food` | Estimates nutrition from a photo uploaded as multipart form data. |
| `POST /api/search-food` | Takes a food name and quantity as JSON and returns nutrition estimates. |
| `POST /api/get-diet-plan` | Takes an age, diet goal, and optional protein preference as JSON and returns meal ideas. |
| `POST /api/health-check` | Takes a selfie as multipart form data and returns photo-quality feedback. |

## Project structure

| Path | What it contains |
| --- | --- |
| [`src/pages/`](src/pages/) | Food analysis, food search, diet plan, selfie check, and informational pages. |
| [`src/api.js`](src/api.js) | The frontend client for sending requests and handling API errors. |
| [`backend/api.cjs`](backend/api.cjs) | Request validation, route handlers, and feature prompts. |
| [`backend/gemini.cjs`](backend/gemini.cjs) | Gemini requests and response handling. |
| [`backend/server.cjs`](backend/server.cjs) | The standalone Express server. |
| [`netlify/functions/foodsnap.mjs`](netlify/functions/foodsnap.mjs) | The Netlify entry point for the shared API. |

## Checks

```sh
npm run lint
npm run build
```

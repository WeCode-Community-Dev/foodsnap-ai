# FoodSnap AI

FoodSnap AI uses Gemini to estimate nutrition from a meal photo or a food name and serving size. It also generates meal ideas and provides feedback on selfie lighting, framing, and focus. [Live FoodSnap AI site](https://foodsnap-ai.netlify.app/)

## Run locally

Use Node.js 22.12 or later. If you don’t already have `backend/.env`, copy `backend/.env.example` to `backend/.env` and set `GOOGLE_GEMINI_API_KEY` to an active Google AI Studio key.

From the repository root, install the frontend and backend dependencies and start the API.

```sh
npm ci
npm --prefix backend ci
npm --prefix backend start
```

In another terminal, run `npm run dev` and open the URL Vite prints. Vite forwards `/api` requests to the local Express server on port 3000.

## Deploy to Netlify

1. In Netlify, add `GOOGLE_GEMINI_API_KEY` under **Project configuration → Environment variables**. Mark it as secret and make it available to **Functions** in the **Production** context. [Netlify function environment variables](https://docs.netlify.com/build/functions/environment-variables/)
2. Deploy the production branch from the repository root. `netlify.toml` configures the Vite build, serves `dist`, and routes `/api` requests to the FoodSnap Netlify Function.
3. Open `/api/status` after publishing and verify that it returns `{"status":"ok"}`. Then search for **Apple, 100 g** to test the Gemini connection.

The default model is `gemini-3.5-flash-lite`. Use the server-side `GEMINI_MODEL` variable to select a different Gemini model that supports images and structured output.

For a separate Express deployment, set the service root to `backend`, use `npm ci` and `npm start`, and set `FRONTEND_URL` to the frontend origin. Set `VITE_API_BASE_URL` in the frontend build to the Express service URL.

## Checks

```sh
npm run lint
npm run build
```

The project started as part of the [WeCode Community FoodSnap AI hackathon](https://github.com/WeCode-Community-Dev/foodsnap-ai).

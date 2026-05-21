# FoodSnap AI — Project Rules (Anti-Hallucination Constitution)

## CRITICAL: Code Quality Rules

### Rule 1: No Hallucinated Imports
- NEVER import a package, library, or module that has not been explicitly installed.
- Before using ANY third-party package, first check if it exists in package.json (frontend) or requirements.txt (backend).
- If it doesn't exist, add it to the dependency file AND run the install command BEFORE writing code that uses it.
- NEVER invent package names. If you're unsure whether a package exists, say so.

### Rule 2: No Hallucinated APIs
- NEVER call an API endpoint that doesn't exist in this project.
- NEVER assume an external API has a specific endpoint without verifying its documentation.
- When integrating with external services (USDA, OpenAI, Supabase), always reference the ACTUAL documented API, not a guessed one.
- If you're unsure about an API's exact endpoint or parameters, say "I need to verify this API" instead of guessing.

### Rule 3: No Hallucinated File Paths
- NEVER import from a file that doesn't exist in the project.
- Before adding an import statement, verify the target file exists.
- Use relative imports consistently. Don't mix relative and absolute import styles.

### Rule 4: Verify Before Declaring Done
- After writing any code, RUN it to verify it works.
- For backend code: run the server and test with a curl command or the built-in browser.
- For frontend code: start the dev server and visually verify in the browser.
- NEVER say "this should work" — run it and SHOW me it works.

### Rule 5: Error Handling is Mandatory
- Every API call must have try/catch or equivalent error handling.
- Every database query must handle connection failures.
- Every file operation must handle missing files.
- Every user input must be validated before processing.
- No bare except/catch blocks — always catch specific errors.

### Rule 6: No Placeholder Code
- NEVER write `// TODO: implement this later` and move on.
- NEVER write `pass` in Python and call a function complete.
- If a function cannot be fully implemented, explain what's missing and what's needed.
- Every function must either work completely or not exist.

### Rule 7: Type Safety
- Backend (Python): Use type hints on all function signatures.
- Frontend (React/TypeScript): Use TypeScript interfaces for all props, state, and API responses.
- Never use `any` type in TypeScript.
- Never use untyped dictionaries in Python where a dataclass or TypedDict would work.

## Architecture Rules

### Tech Stack (Do Not Deviate)
- Frontend: React Native with Expo (TypeScript)
- Backend: Python 3.11+ with FastAPI
- Database: PostgreSQL (via Supabase)
- Cache: Redis (via Upstash, free tier)
- Auth: Supabase Auth
- Object Storage: Cloudflare R2 (free tier: 10GB)
- AI: OpenAI GPT-4o API (primary), with fallback prompt for Gemini
- Nutrition Data: USDA FoodData Central
- Deployment: Backend on Render (free tier), Frontend on Expo/EAS

### Code Style
- Python: Follow PEP 8. Use Black formatter. Max line length 88.
- TypeScript: Follow ESLint recommended. Use Prettier.
- Naming: snake_case for Python, camelCase for TypeScript/React.
- Files: One component per file in frontend. One router per file in backend.

### Git Rules
- Commit after every working feature (not after every file change).
- Commit messages: imperative mood, present tense. "Add user auth endpoint" not "Added auth."
- Never commit secrets, API keys, or .env files.

### Testing Rules
- Every backend endpoint must have at least one happy-path test and one error test.
- Use pytest for Python. Use Jest for TypeScript.
- Run tests before declaring any feature complete.

## Communication Rules
- When uncertain about a requirement, ASK before implementing.
- When a task would take more than 50 lines of code, generate a PLAN first and wait for approval.
- When you encounter an error, show the FULL error message, explain what caused it, and propose a fix.
- Never silently swallow errors or hide failures.

---
description: Verify that the current section/feature is fully working before proceeding
---

## Steps

### 1. Check for syntax errors
- Run the linter on all modified files
- Fix any syntax or type errors

### 2. Check for missing dependencies
- Verify all imports reference installed packages
- Run `pip install -r requirements.txt` or `npm install` if needed

### 3. Start the service
- For backend: start the FastAPI server and verify it responds to health check
- For frontend: start the Expo dev server and verify it renders

### 4. Run tests
- Execute all tests related to the modified files
- Report pass/fail results with details

### 5. Manual verification
- If the feature has a UI, open it in the browser and take a screenshot
- If the feature is an API, make a test request and show the response
- Confirm: "Section verified and working" or "Issues found: [list]"

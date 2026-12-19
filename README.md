# Scholaris — Student Performance Prediction

Scholaris is a student performance workspace with a React front end and a Python prediction API. The prediction form sends the student's academic information to a Random Forest model trained from the included CSV.

## Views

| View | What it does |
| --- | --- |
| **Predict a student** | Submit all 14 academic features to the trained Random Forest backend, then browse saved predictions and their input details. |
| **Performance Analytics** | Visualize pass/fail distribution and actual outcome relationships with attendance, CGPA, study hours, backlogs, and semester. |
| **Improvement Suggestions** | Rule-based recommendations for areas where the student may need improvement, generated from the latest prediction's actual inputs (attendance, study hours, assignments, weak subjects, internal assessment, backlogs, consistency). |

## Accounts and sessions

Create an account from **Get started** before entering the workspace. Signup validates the name, email, and a password of at least 12 characters, then signs the user in and opens the dashboard. Returning users can sign in; logging out revokes the active session.

Accounts, sessions, and prediction history are stored in Supabase PostgreSQL by the Python backend. Passwords are stored as salted PBKDF2-HMAC-SHA256 hashes, never as plaintext. The browser receives a seven-day, HttpOnly, SameSite=Lax session cookie. Prediction history is associated with its account and is only returned to that account. Existing records in the old local SQLite file are not migrated automatically; keep that file as a backup if you need those records.

For an HTTPS deployment, set `SESSION_COOKIE_SECURE=true`. This project does not include email verification, password reset, or login rate limiting, so add those controls before using it as a public production service.

## Run it on Windows

In a PowerShell terminal, set `DATABASE_URL` to the Transaction Pooler connection string from your Supabase project's **Connect** dialog. Keep the password private and do not commit it. The backend requires this variable and connects to PostgreSQL over SSL.

```powershell
$env:DATABASE_URL = "postgresql://postgres.<project-ref>:<password>@<pooler-host>:6543/postgres"
```

Start the backend in that same terminal. It creates the required PostgreSQL tables, trains the model from the CSV on startup, and serves the API at `http://127.0.0.1:8000`.

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal, start the frontend:

```powershell
npm install
npm run dev
```

Vite proxies `/api` requests to the Python backend. The API accepts the same 14 features used during training, rejects out-of-range values, and returns the model prediction and both class probabilities. Signup, login, logout, and all workspace APIs are handled by FastAPI. The backend trains a 500-tree Random Forest using the notebook's selected Random Forest parameters and 80% stratified training split. Each signed-in user's predictions and input features are saved in Supabase PostgreSQL; a generated student reference is used when none is entered. The analytics endpoint computes its charts from the CSV's actual outcomes. API docs are available at `http://127.0.0.1:8000/docs`.

To build the frontend bundle, run `npm run build`.

## Project structure

```
src/
  App.tsx                 App shell and navigation
  index.css               Design tokens (Tailwind v4 @theme), fonts, motion, range styling
  assets/fonts/           Bundled Fraunces + DM Sans subsets (OFL)
  components/
    Sidebar.tsx           Workspace navigation and account controls
    ui.tsx                Buttons, cards, badges, probability ring, tokens
  contexts/
    AuthContext.tsx       Backend-backed account and session state
  pages/
    LandingPage.tsx       Public landing page
    LoginPage.tsx         Signup and sign-in forms
  lib/format.ts           Shared display formatting
  lib/prediction.ts       Prediction API input and response types
  lib/analytics.ts        Dataset analytics API types
  views/                  Prediction, analytics, and suggestions
backend/
  main.py                 CSV-backed model, authentication, and prediction API
  requirements.txt        Python backend dependencies
```

Authentication endpoints are `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`. Prediction history is available through `GET /api/history` and individual details through `GET /api/history/{id}`; these workspace endpoints require a valid session cookie. The database is hosted by Supabase; only the backend receives `DATABASE_URL`, never the frontend.

## About the data and predictions

The prediction screen uses a real scikit-learn Random Forest trained on the included 1,000-row CSV. The model uses `semester`, previous SGPA/CGPA, backlogs, subjects registered, attendance, study habits, consistency, assignment completion, marks, and quiz average. It excludes student IDs, final-semester result, target labels, and class-count columns. The API fits the model at backend startup using an 80/20 stratified split and uses the training partition for predictions.

The dataset is synthetic. Treat results as a technical demonstration, not as the basis for consequential decisions about students.

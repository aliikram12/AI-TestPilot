# AI TestPilot

> **Intelligent Software Testing. Automated Bug Detection.**

AI TestPilot is a modern, frontend-focused AI software quality assurance workspace built with React, Vite, Tailwind CSS, Recharts, Framer Motion, and a minimal serverless AI proxy (`api/grok.js`).

It requires **no traditional backend server**, **no database**, and **no user login system**—persisting non-sensitive workspace history, projects, test cases, and bug reports in browser `localStorage` while keeping AI API credentials strictly server-side.

---

## Key Features

- **Dashboard**: Real-time statistics derived strictly from local workspace state (`0` initial metrics for new users), Recharts visualizations (Testing Activity, Test Pass vs Fail, Bug Severity Distribution), recent runs, and recent bugs.
- **AI Test Case Generator (`/new-test`)**: Generates structured test suites across Positive, Negative, Boundary Value, Edge Case, Functional, Input Validation, and Error Handling categories via `POST /api/grok`.
- **AI Software Analysis Engine**: Senior QA analysis covering key features, weak points, missing validations, possible functional issues, testing strategies, recommended coverage, and engineering improvements.
- **Honest Evidence Separation**: Clearly distinguishes **AI Planned / Potential Issues** from **Execution Confirmed** results and defects.
- **Live API Testing (`/api-testing`)**: Executes browser `fetch()` requests (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with headers, query params, JSON body validation, response timing, destructive-method confirmation dialogs, CORS restriction notices, and AI failure analysis.
- **UI Testing (`/ui-testing`)**: Generates AI UI test plans and supports optional external Playwright browser automation via `/api/playwright` with SSRF protection.
- **Test Cases & Bug Reports**: Full search, filtering, severity sorting, manual editing, details modals, failure root-cause analysis, JSON/CSV exports.
- **QA Reports (`/reports`)**: 13-section executive QA report with PDF download (`jsPDF`), JSON/CSV export, and print layout.
- **Projects & Test History**: Local project management and browser-local run history with individual/bulk deletion.
- **Settings & Accessibility**: Light/Dark theme toggle, testing preferences, full workspace JSON backup, and live serverless proxy health indicator (with zero frontend API key inputs).

---

## Project Structure

```text
AI-TestPilot/
├── api/
│   ├── _security.js         # Rate limiting, CORS headers, payload limits, SSRF URL validator
│   ├── grok.js              # Vercel serverless AI proxy (xAI Grok / Groq)
│   └── playwright.js        # Optional serverless proxy for external Playwright runner
├── frontend/
│   ├── index.html
│   └── src/
│       ├── components/      # Sidebar, TopHeader, Modal, Badges, Logo, AiAnalysisPanel
│       ├── context/         # AppContext (localStorage state & CRUD)
│       ├── layouts/         # MainLayout
│       ├── pages/           # Dashboard, NewTest, Execution, TestCases, ApiTesting, UiTesting, BugReports, History, Projects, Reports, Settings, Help
│       ├── services/        # aiService.js (communicates only with /api/grok and /api/playwright)
│       ├── utils/           # validators.js, exporters.js (PDF/CSV/JSON)
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── public/
│   └── favicon.svg
├── .env.example
├── .gitignore
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

---

## Local Development Setup

1. **Install dependencies**:
   ```bash
   cd AI-TestPilot
   npm install
   ```

2. **Configure server-side environment variables**:
   Copy `.env.example` to `.env.local` and set your private API key:
   ```env
   XAI_API_KEY=your_api_key_here
   ```
   > `api/grok.js` automatically supports both **xAI Grok** (`XAI_API_KEY`) and **Groq** (`GROQ_API_KEY` or `gsk_*` keys).
   > **Security Rule:** Never prefix secret keys with `VITE_`. `vite.config.js` loads `.env.local` strictly into Node's serverless middleware for `/api/grok` and never exposes it to browser bundles.

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173).

4. **Build for production**:
   ```bash
   npm run build
   ```

---

## Deploying to Vercel

1. Push the `AI-TestPilot` repository (or set Root Directory to `AI-TestPilot` in Vercel).
2. In **Vercel Project Settings → Environment Variables**, add:
   - `XAI_API_KEY` (or `GROQ_API_KEY`) = your API key
   - Optional: `ALLOWED_ORIGIN` = your production URL (e.g. `https://your-app.vercel.app`)
   - Optional: `PLAYWRIGHT_SERVICE_URL` and `PLAYWRIGHT_SERVICE_TOKEN` if connecting an external Playwright browser runner
3. Deploy. Vercel builds the React frontend (`dist/`) and automatically serves `api/grok.js` at `/api/grok` and `api/playwright.js` at `/api/playwright`.

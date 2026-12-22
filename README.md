# EcoTrack — Personal Carbon Footprint & Sustainability Monitor

An intelligent full-stack web application that helps individuals track daily CO₂ emissions across transportation, food consumption, and household energy, visualize trends against a personal carbon budget, receive AI-powered sustainability recommendations, and earn achievement badges.

## Live Demo

- **Working Frontend URL:** https://ais-pre-zufrifvxs7n7al7cuoiws2-839839205796.asia-southeast1.run.app

> Before signing in, try the interactive instant emission calculator directly on the landing screen. Sign in with Google to save daily logs, manage your carbon budget, generate AI insights, unlock badges, and export records to CSV.

---

## Project Overview

EcoTrack addresses the lack of an accessible, personalized tool for measuring and reducing everyday carbon emissions. Combining calibrated EPA/DEFRA emission factors with real-time Firebase Firestore persistence and server-side AI insights, it turns daily habit logging into concrete, measurable sustainability actions.

### Key Features

- **Instant Emission Calculator & Daily Logger:** 23 calibrated activity coefficients across **Transportation**, **Food Consumption**, and **Household Energy**, with quick-fill presets, live CO₂e previews, edit/delete history, search/filtering, and CSV export.
- **Interactive Sustainability Dashboard:** Monthly semicircular carbon budget gauge (with accessible text status), 7d / 14d / 30d daily emission trend chart with target line, category share breakdown, and recent activity table.
- **AI Sustainability Recommendations & Coach:** Server-side Gemini integration generating 3 personalized weekly reduction plans from your actual emission history, complete with expandable action steps, completion tracking, and a grounded Q&A sustainability coach.
- **Achievement Badges & Custom Budgets:** 8 milestone badges unlocked automatically from logged habits, budget adherence, and completed recommendations, plus editable monthly/daily CO₂e targets and region context.
- **Curriculum & Architecture View:** Maps all 5 course objectives to working modules, includes a system architecture diagram, and provides a searchable EPA/DEFRA 2024 emission factor library.

---

## Curriculum Alignment (5 Objectives)

| Objective | Focus | Implementation in EcoTrack |
| :--- | :--- | :--- |
| **01** | Analyse Sustainability Requirements & Architecture | Modular React/Express/Firestore architecture, `firebase-blueprint.json`, and in-app Curriculum & Architecture view |
| **02** | Carbon Tracking & Emission Calculation Modules | `src/lib/emissions.ts` with 23 EPA/DEFRA 2024 & Poore/Nemecek factors, live calculator, presets, and activity CRUD |
| **03** | Backend Services, AI & Cloud APIs | Express REST API (`/api/emissions/calculate`, `/api/ai/recommendations`, `/api/ai/coach`), Gemini Interactions API, optional Carbon Interface API lookup, Firebase Firestore |
| **04** | Interactive Sustainability Dashboard | Responsive React + Tailwind CSS UI with Recharts visualizations, custom SVG budget gauge, AI insight cards, and badge tracking |
| **05** | Evaluate, Test & Deploy Full-Stack AI App | Hardened `firestore.rules`, `security_spec.md`, ESLint security-rules audit, `firestore.rules.test.ts` payload matrix, TypeScript checks, and production build |

> **Stack note:** Express (Node.js/TypeScript) and Gemini are used for the backend and AI services (replacing Flask and Groq from the syllabus brief), while the emission endpoint automatically calls the Carbon Interface API for electricity when `CARBON_INTERFACE_API_KEY` is configured and otherwise uses calibrated EPA/DEFRA 2024 factors.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Express 4, TypeScript (`tsx`), Zod validation, `@google/genai` (server-side only)
- **Database & Auth:** Firebase Firestore (Enterprise), Firebase Authentication (Google Sign-In)
- **Security & Testing:** `@firebase/eslint-plugin-security-rules`, strict owner-scoped `firestore.rules`, React `ErrorBoundary`

---

## API Endpoints

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check and active factor/AI configuration flags |
| `POST` | `/api/emissions/calculate` | Computes kg CO₂e, unit factor, source, and equivalents (`activityKey`, `quantity`) |
| `POST` | `/api/ai/recommendations` | Generates 3 structured sustainability recommendations grounded in user totals |
| `POST` | `/api/ai/coach` | Answers follow-up sustainability questions using current footprint context |

---

## Firestore Data Model & Security

Defined in `firebase-blueprint.json` and enforced by `firestore.rules`:

- `/users/{userId}` — Owner-only profile and carbon budget preferences (`email` PII strictly isolated)
- `/users/{userId}/logs/{logId}` — User-scoped carbon activity log entries
- `/users/{userId}/recommendations/{recId}` — Saved AI recommendations and status (`active` / `completed` / `dismissed`)
- `/users/{userId}/badges/{badgeId}` — Immutable unlocked achievement badges

All writes require a verified signed-in owner (`request.auth.uid == userId`), strict key allowlists (`hasAll`/`hasOnly`), field size/range validation, and server timestamps (`request.time`).

---

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**  
   Copy `.env.example` to `.env` and set:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   APP_URL="http://localhost:3000"
   # Optional: enables live electricity estimates via Carbon Interface API
   CARBON_INTERFACE_API_KEY="YOUR_CARBON_INTERFACE_KEY"
   ```

3. **Run the full-stack app**
   ```bash
   npm run dev
   ```
   The app and API server run together at `http://localhost:3000`.

4. **Verify & build**
   ```bash
   npm run lint
   npm run lint:rules
   npm run build
   ```

---

## Project Structure

```text
├── server.ts                  # Express REST API + Vite middleware / static serving
├── firebase-blueprint.json    # Firestore data schema intermediate representation
├── firestore.rules            # Hardened owner-scoped Firestore security rules
├── firestore.rules.test.ts    # Dirty Dozen security payload test specification
├── security_spec.md           # Security invariants and adversarial test matrix
├── src/
│   ├── App.tsx                # Auth gate, Firestore real-time sync, dashboard shell
│   ├── components/            # LandingView, OverviewView, ActivityLogView, InsightsView, BadgesView, CurriculumView, CarbonGauge, ErrorBoundary
│   └── lib/                   # emissions.ts, badges.ts, firebase.ts, types.ts
└── README.md
```

---

## License

Apache-2.0

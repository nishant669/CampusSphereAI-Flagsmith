# CampusSphere AI × Flagsmith — a campus platform that keeps improving itself

> Built for the **WeMakeDevs × Flagsmith "Toggle Wars" Experimentation Hackathon** · Team **bit_brain** · Main entry: **Track 01 — Test Something Real**

CampusSphere AI is a full-stack college portal (Admin / Professor / Student) with attendance, marks, study materials, assignments and an AI assistant. For this hackathon we added a layer where **every student-facing change ships behind a Flagsmith flag, is validated with an A/B experiment, and a human approves the winner**. Even the AI assistant itself is experimented on.

## The problem
Colleges ship portal features by guesswork and never learn whether students use them, while attendance shortage and scattered study resources hurt students. CampusSphere makes the portal measurable and self-improving.

## What we built with Flagsmith

| # | Experiment | Flag (variation keys) | Metric event | Where |
|---|---|---|---|---|
| EXP-1 | Where should the AI assistant live? | `ai_assistant_entry` (`control`, `floating_button`, `dashboard_card`) | `ai_message_sent` | React, client SDK |
| EXP-2 | Plain warning vs AI recovery plan | `attendance_warning_style` (`control`, `ai_recovery_plan`) | `recovery_plan_clicked` | React, only students below 75% are enrolled |
| EXP-3 | Which AI answer style do students like? | `ai_answer_style` (`control`, `stepwise_examples`, `concise_followups`) | `ai_feedback_up` | Node SDK (server-side prompt experiment) |

How Flagsmith is used:
- **Exposures** are recorded with `getExperimentFlag` where the student actually sees the variation. **Conversions** use `trackEvent` with the **same identity** (the Mongo user id, no email/name).
- **Frontend:** `@flagsmith/flagsmith` (`frontend/src/lib/flagsmith.js`, `context/ExperimentContext.jsx`). **Backend:** `@flagsmith/nodejs` (`backend/services/flagsmithService.js`).
- **Fail-safe:** if Flagsmith keys are missing or Flagsmith is down, every user gets the original (control) experience.
- **Experiment Lab (Admin → Experiment Lab):** live win probability per variation, a plain-English AI explanation, an **approval-gated rollout with an audit log**, and an **AI Experiment Designer** that turns a goal into a hypothesis, variations, metric and ready-to-run Flagsmith CLI commands. The AI never changes Flagsmith: a human reviews and runs the commands.
- **Traffic simulator:** `npm run simulate` (identities start with `sim_`). Simulated data is labelled as simulated; real traffic comes from the deployed app.

## How we use the LLM (Adaption + Gemini + Groq)
All AI features share one provider chain (`backend/services/llmService.js`). The order is set by `AI_PROVIDER_ORDER` (default `gemini,groq,adaption`; use `adaption,gemini,groq` to make **Adaption** primary) and falls through automatically if a provider fails.
- **Context-aware chatbot:** uses only the logged-in student's own attendance, marks and due assignments; remembers the last 6 turns; thumbs up/down feedback.
- **Attendance Recovery Planner:** the numbers are computed in code (`classes needed = 3t − 4p` for the 75% rule); the LLM only phrases the plan, with a rule-based fallback.
- **Experiment explainer and designer** in the Experiment Lab.

## Setup (about 15 minutes)
**Prerequisites:** Node.js 18+, a MongoDB URI (Atlas or local), a Flagsmith Cloud account.

```bash
# 1. Backend
cd backend
cp .env.example .env        # Windows: copy .env.example .env
npm install
# fill .env: MONGODB_URI, JWT_SECRET, ADMIN_EMAIL/ADMIN_PASSWORD, FRONTEND_URL=http://localhost:5173,
# ADAPTION_API_KEY (and/or GEMINI_API_KEYS / GROQ_API_KEYS), FLAGSMITH_* (see below)
npm run seed
npm run dev

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env        # set VITE_FLAGSMITH_ENV_KEY
npm install
npm run dev                  # http://localhost:5173
```

**Flagsmith:** follow [`docs/FLAGSMITH_SETUP.md`](docs/FLAGSMITH_SETUP.md): connect a warehouse, create the three flags (every variation needs a key), create the metrics and experiments, start them, then run `cd backend && npm run simulate -- --users 300` and refresh results.

**Without Flagsmith keys** the app runs normally with the control experience. **Tests:** `cd backend && npm test`.

## Demo
Video script: [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md). Demo logins are created by `npm run seed` (see "Login accounts" below).

## Tech stack
React 18 · Vite · Tailwind · Node/Express · MongoDB/Mongoose · JWT · Flagsmith (JS + Node SDKs) · Adaption / Gemini / Groq LLM APIs.

## Hackathon notes (rules compliance)
- The base CampusSphere portal existed before the event (a head start is allowed by rule 4). **Built during the hackathon:** Flagsmith integration, the three experiments, context-aware assistant, Attendance Recovery Planner, Experiment Lab with AI designer/explainer/approval log, simulator, tests and docs.
- Libraries and public APIs used: React, Express, Mongoose, Flagsmith SDKs, Adaption, Gemini and Groq APIs. AI coding assistants helped write parts of the code; the team reviewed and can explain it.
- Entered in Track 01 (main) and optionally Track 02 (human-approved, AI-assisted experiment workflow).
- License: MIT (see `LICENSE`).

---

# CampusSphere AI — Smart College Management & Placement Portal

CampusSphere AI extends the original MERN College Academic Management Portal with an academic-resource hub, placement practice links, teacher assignment publishing/student submissions/grading, and a server-side LLM chatbot.

## Existing capabilities retained
- Admin, Professor and Student roles with protected routes
- Student and professor management, subjects, marks and attendance
- Study material uploads and downloads
- JWT authentication, password hashing and email OTP reset
- Dashboards and attendance warnings

## Added in CampusSphere AI
1. **Campus Hub** available to Admin, Professor and Student roles.
2. **RGPV PYQ directory links** with subject/branch/semester/year search on the linked archive sites. These are independent archives, not official RGPV services; verify syllabus and exam notices on RGPV's official website.
3. **Placement preparation** links for TCS, Infosys, Wipro, Accenture, Capgemini and Cognizant, plus LeetCode, GFG, HackerRank, CodeChef, Codeforces and IndiaBIX.
4. **Assignments**: Admin/Professor can publish an assignment with due date and optional attachment; Students can upload submissions; teachers can review and grade submissions (0–100 with feedback).
5. **CampusSphere AI chatbot**: calls a Groq-compatible OpenAI API from the backend. API keys are never sent to the browser.

## Technology
- Frontend: React 18, Vite, Tailwind CSS, React Router
- Backend: Node.js 18+, Express, MongoDB, Mongoose
- Auth: JWT + bcryptjs
- LLM: Groq-compatible Chat Completions API (optional)

## Setup

### 1. Requirements
- Node.js 18 or newer (Node 20 LTS recommended)
- npm 9+
- MongoDB local instance or MongoDB Atlas

### 2. Backend
```bash
cd backend
npm install
```
Copy `.env.example` to `.env` and configure:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/college_portal
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRE=24h
FRONTEND_URL=http://localhost:5173
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@college.edu
ADMIN_PASSWORD=change_this_password
```
Optional email OTP settings: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`.

Optional AI settings:
```env
GROQ_API_KEY=your_new_groq_api_key
LLM_API_URL=https://api.groq.com/openai/v1/chat/completions
LLM_MODEL=llama-3.3-70b-versatile
```
Get a new key from your provider dashboard. Do not reuse a key that was pasted into a chat, committed, or shared. Never add `.env` to Git.

Start:
```bash
npm run dev
```
The API runs at `http://localhost:5000`.

### 3. Frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Login accounts
The original project's seed script creates initial demo accounts. Check `backend/seed/index.js` for the configured demo credentials and change all default passwords before any public deployment. Do not deploy demo credentials.

## Using the new modules
- Sign in as Student, Professor or Admin and open **CampusSphere AI** from the sidebar.
- **Learning resources** contains RGPV paper archive links and placement/coding practice resources.
- **Assignments**: Admin/Professor publishes; Student submits a file; Admin/Professor views submissions and grades them.
- **AI assistant**: add `GROQ_API_KEY` to `backend/.env`, restart backend, then ask a question in the AI assistant tab. Without a key, the rest of the portal works and the chatbot displays a setup message.

## New API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/assignments` | Authenticated | List assignments |
| POST | `/api/assignments` | Admin/Professor | Publish assignment (multipart form, optional `file`) |
| POST | `/api/assignments/:id/submit` | Student | Submit file |
| GET | `/api/assignments/:id/submissions` | Admin/Professor | Review submissions |
| PATCH | `/api/assignments/submissions/:submissionId/grade` | Admin/Professor | Grade submission |
| POST | `/api/ai/chat` | Authenticated | LLM chat |

## Important notes
- File uploads use the existing Multer configuration and file-size/type restrictions. The configured upload directory must be writable.
- This is a project starter, not a security-audited production deployment. Add stronger per-subject/semester authorization, malware scanning, audit logs, backups, and deployment secrets management before production.
- RGPV question paper sites linked in the portal are independent educational archives. They may change their URLs or paper availability. The portal does not claim affiliation with RGPV and does not invent direct PDF URLs for papers that have not been verified.

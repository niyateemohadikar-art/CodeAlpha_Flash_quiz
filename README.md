# LuminaCards — Flashcard & Quiz Learning Platform

A modern, responsive Flashcard Quiz web application built for the **CodeAlpha App Development Internship**. Students can organize subjects, create Q&A flashcards, study with interactive 3D flip cards, test themselves with auto-generated multiple-choice quizzes, and track long-term learning progress backed by Supabase PostgreSQL and Row Level Security.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router v7
- **Styling:** Tailwind CSS v4, Lucide React Icons
- **Backend & Auth:** Supabase Auth + PostgreSQL + Row Level Security (RLS)
- **Deployment Ready:** Netlify (`netlify.toml` SPA redirects) & GitHub

---

## Key Features

1. **Landing Page**
   - Branded navigation, hero section (*"Learn Smarter, Remember Better"*), interactive sample flip card preview, features showcase, workflow steps, and footer.
2. **Authentication & Protected Routes**
   - Email & password registration and login via Supabase Auth, automatic profile provisioning, session persistence, and route guards for all workspace pages.
3. **Dashboard**
   - Personalized welcome banner, live KPI cards (Total Flashcards, Total Subjects, Cards Studied, Learning Progress %), recently created flashcards, recent session activity, and quick flashcard creation modal.
4. **Flashcard & Subject Management**
   - Full CRUD for flashcards and color-coded subjects, confirmation modals on delete, inline subject creation, search across questions/answers/subjects, and filtering by subject, mastery status, and difficulty.
5. **3D Study Mode**
   - Smooth 3D card-flip animation, Show/Hide Answer toggle, keyboard shortcuts (`Space` to flip, `←`/`→` to navigate), deck shuffling, Known / Need Practice mastery tracking, and session summary.
6. **Multiple-Choice Quiz Mode**
   - Generates quizzes by subject and card count from saved flashcards, calculates live and final scores, highlights correct/incorrect choices, shows full answer review, and logs quiz history.
7. **Profile & Progress**
   - Displays learning analytics (completed cards, mastery rate, average quiz score, daily goal progress), editable profile preferences, completed cards list, and study/quiz history.

---

## Project Structure

```text
Flashcard Quiz App/
├── .env.example
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── README.md
├── supabase/
│   └── schema.sql
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── context/
    │   └── AuthContext.jsx
    ├── lib/
    │   └── supabase.js
    ├── services/
    │   ├── flashcardsService.js
    │   ├── profileService.js
    │   ├── studyService.js
    │   └── subjectsService.js
    ├── components/
    │   ├── ProtectedRoute.jsx
    │   ├── layout/
    │   │   ├── AppLayout.jsx
    │   │   └── BrandLogo.jsx
    │   ├── flashcards/
    │   │   ├── FlashcardFormModal.jsx
    │   │   └── SubjectManagerModal.jsx
    │   └── ui/
    │       ├── ConfirmModal.jsx
    │       ├── EmptyState.jsx
    │       ├── ErrorBanner.jsx
    │       ├── LoadingSpinner.jsx
    │       ├── Modal.jsx
    │       └── StatCard.jsx
    └── pages/
        ├── LandingPage.jsx
        ├── LoginPage.jsx
        ├── RegisterPage.jsx
        ├── DashboardPage.jsx
        ├── FlashcardsPage.jsx
        ├── StudyModePage.jsx
        ├── QuizModePage.jsx
        └── ProfilePage.jsx
```

---

## Local Setup Instructions

### 1. Clone & Install Dependencies

```bash
git clone <your-github-repo-url>
cd "Flashcard Quiz App"
npm install
```

### 2. Configure Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the contents of [`supabase/schema.sql`](./supabase/schema.sql). This creates:
   - `public.profiles` (auto-populated via trigger on `auth.users`)
   - `public.subjects`
   - `public.flashcards`
   - `public.study_progress`
   - `public.study_sessions`
   - Strict Row Level Security (RLS) policies ensuring users can only read/write their own records.
3. In **Authentication → URL Configuration**, add your local (`http://localhost:5173`) and deployed Netlify URLs to **Site URL** / **Redirect URLs**.

### 3. Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your public Supabase credentials from **Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

> **Security Note:** Never put your Supabase `service_role` or `sb_secret_...` key in `.env` or any frontend code. `.env` is listed in `.gitignore`.

### 4. Run Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Production Build & Verification

```bash
npm run lint
npm run build
npm run preview
```

---

## Deploying to GitHub & Netlify

### GitHub

```bash
git init
git add .
git commit -m "feat: build LuminaCards flashcard quiz app"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Netlify

1. Log in to [Netlify](https://app.netlify.com) and click **Add new site → Import an existing project**.
2. Connect your GitHub repository. Netlify automatically reads [`netlify.toml`](./netlify.toml):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **SPA redirect:** `/* -> /index.html (200)`
3. Under **Site configuration → Environment variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. Trigger **Deploy site**. Once live, add your Netlify URL (`https://your-site.netlify.app`) to Supabase **Authentication → URL Configuration → Redirect URLs**.

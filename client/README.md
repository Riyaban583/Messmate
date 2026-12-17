# MessMate — client

React + Vite + Tailwind frontend for MessMate. Implements the design system defined in `../design.md` (colors, typography, components) and consumes the API described in `../docs/api.md`.

## Run locally

```bash
npm install
cp .env.example .env    # set VITE_API_BASE_URL to your running backend
npm run dev
```

## Deploy

The production build uses the deployed Render API by default. In Vercel, set `VITE_API_BASE_URL` to `https://messmate-1-b4ra.onrender.com/api` if you want to configure it explicitly; this variable overrides the default.

## Current state

The backend (`../server`) hasn't been built yet (see `../phases.md` — Phase 1 is next). The frontend is wired to the live API through `src/services/api.js`. Run the backend and provide Supabase environment variables to use database-backed data.

Swapping mock data for live data is a page-level change only — no component or design-system code needs to change.

## Folder structure

```
src/
├── components/   # Reusable, presentational (Navbar, Rating, MenuCard, ComplaintCard, FoodSuggestion, KpiCard, StatusBadge, Button)
├── pages/        # Student-facing routes (Login, Register, Dashboard, Menu, Feedback, Complaints, Suggestions)
├── admin/        # Admin-facing routes (AdminDashboard, ManageMenu, ManageComplaints, ManageSuggestions, Analytics)
├── services/     # Live Axios API client
├── context/      # AuthContext
├── hooks/        # useAuth
├── utils/        # ratingColor.js — semantic color helpers shared by student + admin views
├── App.jsx       # Routes + role-based route protection
├── main.jsx      # Entry point
└── index.css     # Tailwind + design-token component classes (.btn-primary, .card, .badge, ...)
```

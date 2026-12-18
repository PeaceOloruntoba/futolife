# FUTO Life

Fresh Next.js App Router scaffold for the redesign. Existing `.env`, `.env.example`, `.gitignore`, Supabase packages, and the compatible package lock are retained. Screen layouts are placeholders until their reference screenshots arrive.

## Routes in progress

- `/` landing page with a first-visit splash overlay
- `/auth/login`, `/auth/signup`, `/auth/verify`, `/auth/forgot-password`
- `/onboarding`
- App navigation: `/explore`, `/map`, `/hub`, `/chats`, `/me`
- Map directory and place details; Hub squads, schedules, study sessions, and focus rooms; chats, gist, direct/group conversations, friends and friend requests; profile and preference sections under `/me`
- `/admin/[section]`, `/opportunities`, `/articles`, `/privacy`, and `/terms`

Route screens use short page files and shared components in `src/components`. App Router pages stay server-rendered by default; client code is limited to the splash overlay and later interactive features.

## Local development

Use Node.js 20.9 or newer. Install with `npm ci`, then run `npm run dev`. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `.env.example` when backend work begins. OAuth providers, persistent auth, onboarding writes, and all database-backed screens are intentionally left for the backend phase.

This scaffold is for local and staging implementation. Do not deploy it to production while routes are placeholders.

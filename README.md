# FUTO Life

Next.js App Router implementation for the FUTO Life redesign. Supabase Auth is connected for email and Google sign-in, account recovery, onboarding, and profile setup. Several product areas still use local preview data and are not ready for production writes.

## Access rules

- Public: landing, legal pages, articles, opportunities and opportunity details, campus exploration, and the map (`/map` and `/maps`). Guests can explore and browse the campus directory.
- Account required: Hub, Chats, Me, Activities, Leaderboard, editorial submissions, and administrative tools. Admin routes also require at least one recognized `user_roles` entry; server-side access checks run in the layout.
- Applying: opportunity details are public. A signed-in session is required before opening the provider application link. Signed-in visits are recorded in `opportunity_apply_clicks`.
- Guests who choose an account-only item in app navigation get a signup/sign-in modal and can return to the intended route after authentication.

## Routes

- `/` landing page with a first-visit splash overlay
- `/auth/login`, `/auth/signup`, `/auth/verify`, `/auth/forgot-password`
- `/onboarding`
- App navigation: `/explore`, `/map`, `/hub`, `/chats`, `/me`
- Map directory and place details; Hub squads, schedules, study sessions, and focus rooms; chats, gist, direct/group conversations, friends and friend requests; profile and preference sections under `/me`
- `/admin/[section]`, `/opportunities`, `/articles`, `/privacy`, and `/terms`

Route screens use short page files and shared components in `src/components`. App Router pages stay server-rendered by default; client code is limited to the splash overlay and later interactive features.

## Local development

Use Node.js 20.9 or newer. Install with `npm ci`, then run `npm run dev`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Set `SUPABASE_SERVICE_ROLE_KEY` on the server to preserve referral relationships at signup; never expose it as a public variable. Configure the Supabase Auth site URL and allowed redirects to include the app origin and `/auth/callback`; enable Google OAuth if that option should be available. Email confirmation and password recovery use the callback route. The callback preserves a safe in-app `next` path.

Profile setup and settings write to the existing `profiles` and `profile_details` tables; cross-device UI preferences use Auth user metadata because the schema has no preferences table. Community and editorial flows use the existing tables. Auth-gated layouts use `auth.getUser()` on the server; `proxy.ts` refreshes the Supabase session. Database RLS remains necessary for every table operation. Review deployment redirects, role policies, publishing policies, and apply-click policies in a staging Supabase project before production rollout. Game and several other admin/product screens still contain local preview behavior.

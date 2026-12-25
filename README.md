# FUTO Life

## Notification delivery

Apply the notification delivery queue migration after the call lifecycle migration. Set the existing VAPID and Supabase server variables and set `NOTIFICATION_WORKER_SECRET` to a random server secret. Schedule an HTTP POST to `/api/notifications/worker` every minute with `Authorization: Bearer <NOTIFICATION_WORKER_SECRET>`. The worker retries queued push deliveries. The scheduler must be configured in your hosting environment.

Users can install FUTO Life from the browser install menu or the install button in Notifications. Web push requires browser permission and HTTPS. On iOS, users must add the app to the Home Screen and enable notifications there.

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

Study Together, calls, and notification delivery use the migrations in `supabase/migrations/`. Compare them with the target Supabase migration history before applying. Generate web-push keys with `node scripts/generate-vapid.mjs`, then set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and a real `VAPID_SUBJECT` on the server. Web push requires HTTPS outside localhost. Calls use browser peer connections; configure `TURN_SERVER_URLS` and `TURN_SHARED_SECRET` for a coturn server using TURN REST credentials. Group calls are limited to six participants while using peer-to-peer mesh.

### Cloudflare Realtime TURN

Create a TURN key in Cloudflare Realtime and set `CLOUDFLARE_TURN_KEY_ID` to its ID and `CLOUDFLARE_TURN_KEY_SECRET` to its secret in the server environment. The call endpoint generates short-lived browser credentials on demand. These settings take precedence over coturn settings. Restart or redeploy after changing environment variables. Cloudflare publishes its current pricing in the [TURN FAQ](https://developers.cloudflare.com/realtime/turn/faq/).

Web push also requires `SUPABASE_SERVICE_ROLE_KEY` on the server and browser permission in notification settings. In-app notifications are stored in the database. Push dispatch currently starts from the initiating browser, so delivery can be missed if that request fails. A server-side delivery queue and retry worker remain to be deployed for guaranteed retry behavior. Verify calls and push on the deployed HTTPS origin with two accounts before rollout.

Profile setup and settings write to the existing `profiles` and `profile_details` tables; cross-device UI preferences use Auth user metadata because the schema has no preferences table. Community and editorial flows use the existing tables. Auth-gated layouts use `auth.getUser()` on the server; `proxy.ts` refreshes the Supabase session. Database RLS remains necessary for every table operation. Review deployment redirects, role policies, publishing policies, and apply-click policies in a staging Supabase project before production rollout. Game and several other admin/product screens still contain local preview behavior.

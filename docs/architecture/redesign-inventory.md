# FUTO Life redesign inventory

Reviewed on 2026-12-18. This is a local codebase inventory to support the screen-by-screen redesign. It does not describe or verify the currently deployed production build.

## Current application state

The active `src` tree is already a small Next.js App Router scaffold. Public page bodies are placeholders intended to be replaced as the new flows are specified. The root layout, route structure, shared site frame, SEO metadata helpers, admin authorization layout, Supabase clients, API handlers, and database migrations are present. The local README also warns that the scaffold is not ready to deploy.

The dated local backup of the project files is in `.local-backups/pre-redesign-2026-12-18/`. It includes the current local `.env` for continuity, so keep this ignored backup private and never commit it. Git internals and installed `node_modules` are excluded; dependency manifests, source, SQL migrations, scripts, docs, and public assets are included.

## Route map

| Area | Routes |
| --- | --- |
| Public | `/`, `/explore`, `/map`, `/leaderboard`, `/articles`, `/articles/[slug]`, `/opportunities`, `/opportunities/[slug]`, `/opportunities/submit`, `/privacy`, `/terms`, `/reset-password` |
| Community | `/community`, `/community/feed`, `/community/friends`, `/community/messages`, `/community/messages/[conversationId]`, `/community/notifications`, `/community/profile`, `/community/profile/[profileId]` |
| Admin | `/admin` redirects to `/admin/dashboard`; `/admin/[section]` uses the role-aware workspace layout. Sections include dashboard, users, opportunity, applications, community, campus, activities, and settings. `/opportunities/admin` redirects into the admin workspace. |
| API and auth | `/api/profile`, `/api/locations`, `/api/opportunities/apply-click`, `/api/admin/users`, `/api/admin/roles`, `/auth/callback` |

## Backend and data to preserve

- Browser and server Supabase clients live in `src/lib/supabase/`. `proxy.ts` refreshes the auth session when public Supabase environment variables are configured.
- API handlers remain in `src/app/api/`. Profile reads and writes use the signed-in user's ID; user invitations and module-role administration use the server-only service-role key after checking the caller's admin role.
- `src/lib/admin/access.ts` is the UI role-to-section map. Admin layout independently reads the signed-in user's `user_roles` rows on the server. Database RLS and security-definer role functions are the underlying authorization boundary.
- The migration history in `supabase/migrations/` covers profiles and campus locations, social/community data, admin and moderation roles, opportunities and articles, activity/reward features, and leaderboard payout. Keep existing IDs, constraints, policies, functions, triggers, and storage buckets compatible with the live database. Review the remote migration state before proposing or applying schema changes.
- Important existing tables include `profiles`, `user_roles`, `campus_locations`, social and chat tables, `activity_logs`, `opportunities`, `articles`, and game economy/leaderboard tables. The migrations, not this summary, are authoritative for exact columns and policies.

## Admin role access

| Role | Access |
| --- | --- |
| `super_admin` | All admin sections |
| `opportunities_admin` | Dashboard, activities, opportunity, applications |
| `community_admin` | Dashboard, activities, users, community |
| `platform_admin` | Dashboard, activities, users, campus, settings |

Role visibility is not a substitute for server authorization. Preserve the server checks and database RLS when replacing the dashboard screens or adding mutations.

## Runtime and SEO baseline

- Next.js `16.5.3`, React `19.2`, TypeScript `5.9`; the documented local runtime is Node 20.9 or newer.
- App Router conventions are documented in the installed package at `node_modules/next/dist/docs/`. Next 16 uses `proxy.ts` (not the deprecated `middleware.ts` convention).
- Root metadata sets `https://futolife.app` as the metadata base; sitemap and robots route files exist. Preserve canonical URLs and prevent private account/admin routes from entering public indexing.
- The current sitemap is a short hard-coded list and omits dynamic article and opportunity detail URLs. Add public published records to it during the redesign; keep admin and authenticated community surfaces out of search results.
- `npm ls next @supabase/ssr @supabase/supabase-js --depth=0` resolves the installed top-level packages. This supports that `node_modules` is usable for those packages; it does not validate a clean install from the lockfile.

## Rebuild approach

Keep route files small and use route-specific components, feature folders, shared server-only data access, and thin Supabase-backed handlers. Replace placeholder screens only after their screenshot and behavior are defined. Keep the current SQL history unchanged until a specific screen requirement demonstrates a database gap; then add a forward-only migration and verify it against a safe environment before production rollout. Staging should be the integration target before production.

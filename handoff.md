# FUTO Life engineering and product handoff

## Scope and status

This handoff describes the checked-in Next.js redesign and the historical database definitions retained in the local pre-redesign backup. It does not establish the state of a deployed application or live Supabase project. The historical migration files are absent from the tracked tree. The schema appendix is a reference extracted from those files, in migration order. It includes table creation and column additions, rather than a verified live database dump. Later constraints, indexes, triggers, functions, storage configuration and other changes require the original migrations and a database inventory for a complete reconstruction.

The current app is a local prototype. Supabase packages are installed, but the active source does not connect account forms or application data to Supabase. Several screens store changes on the current device. The historical implementation and gameplay plan describe additional capabilities that have not been carried into this tree.

## Running the project

- Use Node.js 20.9 or newer and run `npm ci`, then `npm run dev`.
- Run `npm run lint` for linting and `npm run build` for the production build. The build script uses webpack.
- Stack: Next.js 16.5.3 App Router, React 19, TypeScript, Three.js, Supabase SDK, Tailwind/PostCSS and plain CSS.
- `src/app` contains routes and layouts. `src/features` contains feature screens and local data. `src/components` holds shared navigation and forms. `public/images` contains artwork. `docs/map-data` contains map sources and working data. `scripts` generates map and library artwork.
- Environment variable names are listed in `.env.example`. Do not copy local environment values into handoff documents or commits.

## User journey

1. The landing page at `/` offers Enter Campus, Sign in and Take a tour. Enter Campus opens Explore directly.
2. The tour at `/tour` and `/tour/[stop]` walks through exploration, map, community, study, settings, account screens, resources and staff tools. Its index links directly to stops. The settings entry can return to Me.
3. Account screens at `/auth/login`, `/auth/signup`, `/auth/verify`, `/auth/forgot-password` and `/auth/reset-password` render forms. Submissions currently display a not-connected notice. Google sign-in is also a placeholder. Signup collects display name, user type, optional referral code, year and department.
4. `/onboarding` introduces profile setup and `/onboarding/avatar` offers six avatar choices. Continue and skip open Explore. Avatar selection in this flow is transient.
5. The main app navigation exposes Explore, Map, Hub, Chats and Me. The app layout does not require a session in the current tree.

## Explore and map

Explore loads a Three.js campus engine on the client and reports a loading or unavailable state when appropriate. It provides first- and third-person camera views, keyboard movement, drag-to-look, optional directional controls, M for map and C for camera. Graphics preferences and double-click movement are passed to the engine. The world is generated in `campus-world.ts` with illustrative buildings, roads, scenery, an avatar and collision barriers.

The map at `/map` and `/map/directory` provides a schematic canvas, pan/zoom, a searchable directory and category filters. `/map/directory/[place]` opens place details. Mapped entries offer illustrative route steps and estimates. Unmapped entries remain searchable without directions. The user position and route values are static samples. Map artwork and source files in `docs/map-data` are working material. The map and 3D world should be reconciled with an approved, surveyed campus dataset before using them for real navigation.

## Community

- `/chats` displays department, hostel, course and friend spaces using sample data. Group and direct routes open a thread at `/chats/groups/[conversation]` and `/chats/direct/[conversation]`. The composer appends local messages and supports a sample reaction. The sample voice note uses browser speech synthesis.
- `/chats/gist` supports composing text posts, liking and replying. Posts and replies persist in local storage. There is no shared feed or server moderation in the current implementation.
- `/chats/friends`, `/chats/friends/[profile]` and `/chats/friends/requests` show sample profiles and request actions. Request state is component-local and resets on navigation.
- Chat messages and gist posts use `useLocalState`, which synchronizes local storage changes across tabs on the same device. They do not deliver to other users. Chat tabs and several direct/group index routes provide additional navigation.
- Historical migrations describe friendships, posts, comments, reactions, hashtags, reports, conversations, message reads, message actions, notifications, referrals and activity records. These are not connected to the current screens.

## Hub and study

- `/hub` is the Night Library. Browse sample rooms, filter by department or level, open all sessions at `/hub/sessions`, or visit Study Squad.
- `/hub/focus` and `/hub/focus/[session]` lead to focus room screens. The timer starts and pauses a 25-minute countdown. Room chat uses the local thread component. Mic, camera and screen-sharing controls are visual previews. Live calls and screen capture are not connected.
- `/hub/squads` shows sample members, goals, nudges and a study leaderboard. Sharing and goal toggles are local component state.
- `/hub/schedule` selects date, time, course, friends and reminder options. Confirmation saves one class in local storage and returns to Hub. No actual invitations or notifications are sent.

## Me and preferences

`/me` and its profile, controls, graphics, audio, privacy and notifications routes expose device preferences. The settings store persists display name, department, year, avatar, theme, movement options, graphics, audio selection, volume, visibility preferences and notification toggles in local storage. Theme changes update the document. Explore consumes some graphics and movement preferences. Audio selection, notification delivery and server-side visibility enforcement are not connected.

## Public publishing and administration

The current `/articles` and `/articles/[slug]` pages are placeholders for stories and guides. `/opportunities` and `/opportunities/[slug]` are placeholders for scholarships, internships, jobs and grants. Their current page shells do not fetch or publish records. Public listings, search, editorial review, external application links and click tracking remain integration work.

`/admin/[section]` recognizes dashboard, users, opportunities, community, campus, activities and settings. The current layout links to dashboard, users and opportunities. Each section renders a placeholder. Historical documentation describes separate staff roles for opportunities, community and platform work. The current layout does not implement the historical staff workflow.

Suggested publishing workflow for implementation

1. Staff create a draft with title, slug, source, description, category and relevant dates.
2. An editor reviews accuracy, attribution, eligibility and application links before publishing.
3. Public pages show published content and distinguish external applications from confirmed submissions.
4. Staff can correct, reject or archive content and record editorial decisions.

## Game and rewards

The active Explore screen provides movement and camera interaction. It has no connected wallet, claim UI, store, persistent XP, vehicle tickets or leaderboard. `docs/gameplay-plan.md` documents an earlier starter slice and planned expansion. Treat its implementation claims as historical until the relevant code and database are restored and checked.

The historical game model includes daily login and quiz challenges, XP, a non-cash coin ledger, inventory, purchases, ride use and weekly leaderboard winners. The earlier plan uses Africa/Lagos day boundaries, capped streak bonuses and one-time claims. It keeps location missions in preview until arrival events can be verified. The proposed economy has no cash-out, peer transfer or paid coin purchase. Cosmetics and in-game ride tickets are possible sinks.

The historical plan also discusses bikes, shuttle fleets and future social missions. The current world does not connect these features. Treat physical campus transport and game travel as separate experiences. Confirm reward amounts and eligibility against the historical migration definitions and product decisions before restoring them.

## Integration priorities

1. Recover the migration history into version control from an approved source and compare it with the intended Supabase environment. The appendix alone cannot recreate the database.
2. Restore account/session flows and onboarding persistence, then connect profile and preferences.
3. Implement publishing and admin workflows around the agreed content lifecycle.
4. Connect community, conversations, notifications and moderation to shared data.
5. Restore game state and claims, then connect a reviewed event source and test retry behavior before enabling location rewards.
6. Validate map provenance and reconcile 2D and 3D coordinates. Test mobile controls and focus-room behavior with representative devices.
7. Replace legal placeholders after the operator confirms the draft policies below and the actual data practices.

## Draft terms of use

**Draft for operator and legal review.** Confirm the operator's legal name, contact, effective date and applicable jurisdiction before publication. These terms assume the intended service described above.

### Using FUTO Life

FUTO Life provides campus exploration, community and study tools, along with articles and opportunity listings. Use the service lawfully and provide accurate account information. Keep your login details private and tell the support team if you suspect someone has accessed your account.

### Community conduct

Treat other members respectfully. Do not harass, threaten, impersonate, spam, distribute unlawful material or share another person's private information without permission. Only upload material you own or have permission to share. You retain ownership of your content and permit FUTO Life to display and process it as needed to operate the features you choose to use.

Members may report content for review. The team may remove content or restrict accounts when reasonably necessary to address violations or protect the community. Contact support to request a review of a moderation decision.

### Opportunities and articles

Listings and articles are provided for information. Check eligibility, deadlines and application requirements with the original provider. External providers manage applications and decisions under their own terms. Opening an application link does not confirm submission or acceptance. Editorial submissions may be reviewed, edited or declined.

### Campus and game features

Campus maps and game scenes may contain illustrative or unverified locations. Confirm important directions with current university sources. Game coins and XP are for in-app use only, have no cash value and cannot be transferred or withdrawn. Available challenges and items may change. Any additional reward rules should be shown before a claim or purchase.

### Availability and changes

Features may change or be temporarily unavailable. The service does not guarantee admission, employment, funding or a particular outcome. These terms do not limit rights that cannot legally be excluded. The team will publish material changes with an updated effective date and provide notice where required.

### Contact

For questions or moderation appeals, contact [monitored support address]. Effective date [insert date].

## Draft privacy notice

**Draft for operator and legal review.** Confirm the actual processing practices, lawful bases, retention periods, processors and contact details before publication. The current prototype stores certain preferences, messages and posts on the device. The proposed connected service would process additional data as described below.

### Who handles your information

[Legal operator name and address] operates FUTO Life. Contact [privacy email] for questions or requests about your personal data.

### Information and purposes

Account information may include email, display name, student or visitor classification, department, study year, avatar and optional profile details. We use it to operate accounts and help members discover profiles. Optional profile information should be visible according to the choices presented when it is collected.

Community activity may include posts, replies, reactions, friend requests, messages, reports and notification preferences. We use it to deliver community features and review reports. Study settings may include room participation, schedules and optional sharing of focus statistics. Avoid putting sensitive information in public posts or messages.

Game features may record challenge claims, points, purchases of in-game items and related activity. Opportunity links may record a signed-in click and the listing opened. We do not receive confirmation of an external application unless the provider separately supplies it and we disclose that arrangement.

Operational records may include timestamps and account activity needed to run the service, investigate misuse and maintain service reliability. The team should identify and disclose the lawful basis for each processing purpose before launch. Where processing relies on consent, you may withdraw it.

### Sharing and providers

Information is shared with other members according to the feature and visibility choices presented. Staff may access information needed to administer the service and review reports. Hosting, authentication, database and storage providers may process data on the operator's behalf. External opportunity sites have their own privacy notices. Publish the actual providers, processing locations and applicable transfer safeguards here before launch.

### Storage and retention

Browser storage may retain local preferences and prototype content on your device. Clearing site data removes local copies. Connected account data should be retained only for the periods needed for the stated purposes and applicable legal obligations. [Insert approved retention periods for accounts, messages, reports, logs, rewards and backups.]

### Your choices and rights

You can review available profile and visibility settings. Depending on applicable law, you may request access, correction, deletion, restriction or portability, or object to certain processing. Contact [privacy email] to make a request. We may need to verify your identity. You may also lodge a complaint with the Nigeria Data Protection Commission.

### Children, cookies and changes

[Insert approved age requirements and procedures for children.] Describe any cookies, analytics or advertising actually enabled and provide choices where required. We will publish changes to this notice with an updated date and notify you where required. Effective date [insert date].

The draft references the [Nigeria Data Protection Act 2023](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf). The operator should confirm applicable obligations with qualified counsel. Historical legal pages in the backup contain older claims about fixed FLN rewards, advertising and moderation thresholds. Those claims need confirmation before reuse.


## Historical product details

The redesign inventory names `super_admin`, `opportunities_admin`, `community_admin` and `platform_admin` as staff roles. It associates opportunities and applications with publishing staff, community and user work with community staff, and campus and settings with platform staff. This is a description of the earlier workspace. The active admin section list has no separate applications or articles screen.

The historical publishing tables distinguish opportunity categories, opportunities and articles. Opportunities carry organization, eligibility, benefits, documents, deadline, source and application URLs, review status and verification timestamps. Articles carry a slug, excerpt, content, section, author, cover image and publication status. The historical apply-click table records opening an external link. It does not establish that an application was submitted.

The initial game seed defined a daily login, two one-time quizzes and two discovery challenges. A later migration changed the daily login to 20 coins and added 500 daily arithmetic questions worth 25 coins and 25 XP each. The initial one-time quizzes were worth 20 coins and 50 XP, and 15 coins and 35 XP respectively. The initial discovery entries were worth 40 coins and 100 XP for Senate and 35 coins and 90 XP for the library. These are historical seed values and may differ from deployed values.

The initial store seed priced a bike ticket at 12 coins and a permanent backpack at 120. Shuttle, taxi and compact-car entries were initially inactive. Later migrations describe 100 FLN per recorded referral and weekly leaderboard awards of 100, 70, 50, 30 and 10 for ranks one through five. The historical leaderboard uses Africa/Lagos weeks. Confirm the actual configuration and current product policy before displaying any amounts.

The current root layout sets the FUTO Life metadata base and initializes the device theme and splash state. The sitemap lists the home, opportunities, articles, privacy and terms pages. It does not enumerate article or opportunity detail records. The robots file excludes several app areas from crawling.

## Historical database schema reference

The following definitions come from the pre-redesign migrations, in chronological order. Table creation and column additions are reproduced here for reference. Constraints added later are listed where present. This is an archival extract and is not a runnable migration set or a verified snapshot of the live database. Indexes, functions, triggers, storage, grants and policies are outside this table extract. PostgreSQL and Supabase also maintain managed schemas such as `auth`.

### 202610300001_initial_schema.sql

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 48),
  department text check (department is null or char_length(department) <= 80),
  year_of_study smallint check (year_of_study is null or year_of_study between 1 and 7),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campus_locations (
  id text primary key,
  name text not null,
  category text not null,
  description text,
  latitude double precision,
  longitude double precision,
  local_x double precision,
  local_z double precision,
  position_status text not null default 'unverified' check (position_status in ('verified','provisional','unverified')),
  evidence jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((latitude is null and longitude is null) or (latitude between -90 and 90 and longitude between -180 and 180))
);
```

### 202611020001_social_features.sql

```sql
alter table public.profiles add column if not exists bio text check (bio is null or char_length(bio) <= 280);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_tags (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group')),
  title text check (title is null or char_length(title) between 1 and 80),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'direct' and title is null) or kind = 'group')
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
```

### 202611020002_admin_campus_dashboard.sql

```sql
create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.campus_locations add column if not exists image_url text;
```

### 202611020003_referrals_moderation.sql

```sql
alter table public.profiles add column if not exists is_suspended boolean not null default false;

alter table public.profiles add column if not exists referral_code text;

alter table public.profiles add column if not exists suspension_reason text;

alter table public.profiles add column if not exists suspended_at timestamptz;

alter table public.profiles add column if not exists suspended_by uuid references auth.users(id) on delete set null;

alter table public.profiles alter column referral_code set default lower(substr(replace(gen_random_uuid()::text,'-',''),1,12));

alter table public.profiles alter column referral_code set not null;

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (referrer_id<>referred_id)
);

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete set null,
  post_key uuid not null,
  post_author_id uuid references public.profiles(id) on delete set null,
  post_snapshot text not null default '',
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check(reason in ('spam','harassment','hate_or_abuse','sexual_content','violence','false_information','other')),
  details text check(details is null or char_length(details)<=1000),
  status text not null default 'pending' check(status in ('pending','reviewed','dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
```

### 202611020004_post_hashtags.sql

```sql
create table if not exists public.post_hashtags (
  post_id uuid not null references public.posts(id) on delete cascade,
  hashtag text not null check(char_length(hashtag) between 1 and 32),
  created_at timestamptz not null default now(),
  primary key(post_id,hashtag)
);
```

### 202611030001_chat_receipts_media.sql

```sql
alter table public.messages
  add column if not exists message_kind text not null default 'text'
    check (message_kind in ('text','image','video','document','voice')),
  add column if not exists attachment_bucket text,
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_size bigint,
  add column if not exists attachment_mime text;

alter table public.messages drop constraint if exists messages_attachment_metadata_check;

alter table public.messages add constraint messages_attachment_metadata_check check (
  (message_kind='text' and attachment_bucket is null and attachment_path is null and attachment_name is null and attachment_size is null and attachment_mime is null)
  or
  (message_kind<>'text' and attachment_bucket is not null and attachment_bucket in ('chat-images','chat-attachments') and attachment_path is not null and attachment_name is not null and attachment_size is not null and attachment_size between 1 and 26214400 and attachment_mime is not null and ((message_kind='image' and attachment_bucket='chat-images' and attachment_size<=10485760) or (message_kind<>'image' and attachment_bucket='chat-attachments')))
);

create table if not exists public.message_reads (
  message_id uuid not null references public.messages(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key(message_id,profile_id)
);
```

### 202611030002_notifications_activity_log.sql

```sql
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default 'FUTO Life member',
  notification_type text not null check (notification_type in ('friend_request','friend_accepted','message')),
  title text not null,
  summary text not null,
  target_path text not null,
  entity_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

### 202611050001_profile_social_details.sql

```sql
create table if not exists public.profile_details (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  gender text check (gender is null or gender in ('Male','Female')),
  date_of_birth date check (date_of_birth is null or date_of_birth >= date '1900-01-01'),
  dob_visibility text not null default 'private' check (dob_visibility in ('private','friends','public')),
  hometown text check (hometown is null or char_length(hometown) <= 100),
  interests text check (interests is null or char_length(interests) <= 280),
  social_link text check (social_link is null or (char_length(social_link) <= 200 and social_link ~ '^https://[^[:space:]]+$')),
  updated_at timestamptz not null default now()
);
```

### 202611050002_profile_community_type.sql

```sql
alter table public.profiles
  add column if not exists member_type text not null default 'student'
    check (member_type in ('student','alumni','visitor')),
  add column if not exists alumni_set text
    check (alumni_set is null or alumni_set ~ '^[0-9]{2}/[0-9]{2}$');

alter table public.profile_details drop constraint if exists profile_details_date_of_birth_check;

alter table public.profile_details add constraint profile_details_date_of_birth_check
  check (date_of_birth is null or date_of_birth >= date '1900-01-01');
```

### 202611080001_chat_message_actions.sql

```sql
alter table public.messages
  add column if not exists edited_at timestamptz,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists reply_to_id uuid references public.messages(id) on delete set null;

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('👍','❤️','😂','😮','😢','🙏')),
  created_at timestamptz not null default now(),
  primary key(message_id,profile_id)
);
```

### 202611080002_message_delete_for_me.sql

```sql
create table if not exists public.message_hidden_for_profiles (
  message_id uuid not null references public.messages(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key(message_id,profile_id)
);
```

### 202611090001_game_economy_and_challenges.sql

```sql
create table if not exists public.game_challenges (
  id text primary key,
  title text not null,
  description text not null,
  category text not null,
  challenge_type text not null check (challenge_type in ('daily_login','trivia','discovery','route','social')),
  repeat_period text not null default 'once' check (repeat_period in ('once','daily','weekly')),
  coin_reward integer not null default 0 check (coin_reward between 0 and 1000),
  xp_reward integer not null default 0 check (xp_reward between 0 and 5000),
  prompt text,
  choices jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_challenge_answers (
  challenge_id text primary key references public.game_challenges(id) on delete cascade,
  accepted_answers text[] not null
);

create table if not exists public.game_challenge_claims (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id text not null references public.game_challenges(id),
  cycle_key text not null,
  request_id uuid not null,
  coins_awarded integer not null,
  xp_awarded integer not null,
  claimed_at timestamptz not null default now(),
  unique(profile_id, challenge_id, cycle_key),
  unique(profile_id, request_id)
);

create table if not exists public.game_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  coins_delta integer not null check (coins_delta between -100000 and 1000),
  xp_delta integer not null default 0 check (xp_delta between 0 and 5000),
  entry_type text not null check (entry_type in ('challenge_reward','store_purchase','ride_ticket_use','admin_adjustment')),
  source_id text not null,
  idempotency_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(profile_id, idempotency_key)
);

create table if not exists public.game_progress (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  daily_streak integer not null default 0 check (daily_streak between 0 and 10000),
  best_daily_streak integer not null default 0 check (best_daily_streak between 0 and 10000),
  last_daily_claim date,
  updated_at timestamptz not null default now()
);

create table if not exists public.game_store_items (
  id text primary key,
  name text not null,
  description text not null,
  category text not null check (category in ('cosmetic','bike_fare','shuttle_fare','taxi_fare','vehicle')),
  price_coins integer not null check (price_coins between 1 and 100000),
  purchase_type text not null check (purchase_type in ('consumable','permanent')),
  quantity_per_purchase integer not null default 1 check (quantity_per_purchase between 1 and 100),
  active boolean not null default true
);

create table if not exists public.game_inventory (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null references public.game_store_items(id),
  quantity integer not null default 0 check (quantity between 0 and 100000),
  acquired_at timestamptz not null default now(),
  primary key(profile_id, item_id)
);

create table if not exists public.game_purchases (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null references public.game_store_items(id),
  request_id uuid not null,
  price_coins integer not null,
  quantity integer not null,
  purchased_at timestamptz not null default now(),
  unique(profile_id, request_id)
);

create table if not exists public.game_ride_uses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null references public.game_store_items(id),
  request_id uuid not null,
  used_at timestamptz not null default now(),
  unique(profile_id, request_id)
);
```

### 202611100001_campus_vehicle_fleet.sql

```sql
create table if not exists public.campus_vehicle_fleet (
  vehicle_id text primary key,
  vehicle_kind text not null check (vehicle_kind in ('bike','shuttle')),
  display_name text not null,
  capacity smallint not null check (capacity between 1 and 18),
  active boolean not null default true
);

create table if not exists public.campus_vehicle_sessions (
  vehicle_id text not null references public.campus_vehicle_fleet(vehicle_id),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  seat_no smallint not null,
  request_id uuid not null,
  boarded_at timestamptz not null default now(),
  heartbeat_at timestamptz not null default now(),
  primary key(vehicle_id,seat_no),
  unique(profile_id),
  unique(profile_id,request_id)
);
```

### 202611100002_expand_campus_shuttle_fleet.sql

```sql
create table if not exists public.campus_vehicle_schedule_state (
  singleton boolean primary key default true check(singleton),
  schedule_epoch timestamptz not null default now()
);
```

### 202611160001_opportunities_publishing.sql

```sql
alter table public.user_roles drop constraint if exists user_roles_role_check;

alter table public.user_roles add constraint user_roles_role_check
  check (role in ('admin','opportunities_admin'));

create table if not exists public.opportunity_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  organization text not null,
  category_id uuid references public.opportunity_categories(id) on delete set null,
  summary text not null default '',
  description text not null default '',
  eligibility text not null default '',
  benefits text not null default '',
  required_documents text not null default '',
  location text not null default 'Online',
  deadline timestamptz,
  application_instructions text not null default '',
  source_url text not null,
  application_url text not null,
  status text not null default 'draft' check(status in ('draft','pending_review','published','rejected','archived')),
  featured boolean not null default false,
  verified_at timestamptz,
  last_checked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text not null default '',
  content text not null default '',
  section text not null default 'Guides',
  cover_image_url text,
  status text not null default 'draft' check(status in ('draft','published','archived')),
  featured boolean not null default false,
  author_name text not null default 'FUTO Life Editorial Team',
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.opportunities drop constraint if exists opportunities_source_url_http;

alter table public.opportunities add constraint opportunities_source_url_http check(source_url ~* '^https?://');

alter table public.opportunities drop constraint if exists opportunities_application_url_http;

alter table public.opportunities add constraint opportunities_application_url_http check(application_url ~* '^https?://');

alter table public.articles drop constraint if exists articles_cover_image_url_http;

alter table public.articles add constraint articles_cover_image_url_http check(cover_image_url is null or cover_image_url ~* '^https?://');

alter table public.articles drop constraint if exists articles_status_check;

alter table public.articles add constraint articles_status_check check(status in ('draft','pending_review','published','rejected','archived'));
```

### 202611170001_admin_roles_workspace.sql

```sql
alter table public.user_roles drop constraint if exists user_roles_role_check;

alter table public.user_roles add constraint user_roles_role_check
  check (role in ('super_admin','opportunities_admin','community_admin','platform_admin'));
```

### 202611260001_daily_questions_rewards_apply_clicks.sql

```sql
alter table public.game_wallet_ledger drop constraint if exists game_wallet_ledger_entry_type_check;

alter table public.game_wallet_ledger add constraint game_wallet_ledger_entry_type_check
  check (entry_type in ('challenge_reward','store_purchase','ride_ticket_use','admin_adjustment','referral_reward'));

create table if not exists public.opportunity_apply_clicks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  profile_display_name text not null default '',
  opportunity_id uuid references public.opportunities(id) on delete set null,
  opportunity_title text not null default '',
  opportunity_slug text not null default '',
  clicked_at timestamptz not null default now()
);
```

### 202612010001_weekly_leaderboard.sql

```sql
alter table public.game_wallet_ledger drop constraint if exists game_wallet_ledger_entry_type_check;

alter table public.game_wallet_ledger add constraint game_wallet_ledger_entry_type_check
  check (entry_type in ('challenge_reward','store_purchase','ride_ticket_use','admin_adjustment','referral_reward','leaderboard_reward'));

create table if not exists public.weekly_leaderboard_winners (
  cycle_start date not null,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  rank integer not null check (rank between 1 and 5),
  display_name text not null,
  avatar_url text,
  score integer not null check (score >= 0),
  reward integer not null check (reward in (100,70,50,30,10)),
  paid_at timestamptz not null default now(),
  primary key (cycle_start, rank),
  unique (cycle_start, profile_id)
);
```


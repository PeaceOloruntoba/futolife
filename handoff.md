# FUTO Life handoff

## Scope and source of truth

FUTO Life combines a virtual campus, student community and editorial opportunity directory. Next.js 16 and React 19 serve the app, Supabase supplies Auth, Postgres, Storage and Realtime, and the campus world runs in an iframe at /campus/index.html. This handoff describes the checked-in implementation. The deployed database and environment were not inspected. The SQL appendix records migration definitions in order; later migrations can supersede earlier definitions.

## User journey

- / is the public landing page. /explore opens the campus experience for guests and signed-in users. Guests can move through the world and browse places. Sign-in and sign-up use Supabase Auth, email confirmation and /auth/callback. /reset-password handles password recovery. Profile setup collects student, alumni or visitor details. Email confirmation proves mailbox access, with no independent enrollment verification.
- Desktop movement uses WASD, arrows and Shift. Touch controls provide a joystick, look and run. The React wrapper handles directory search, map display, nearby players, notifications, social access and the game hub. Location sharing is a user preference. World coordinates describe a virtual space.
- Campus records carry local X/Z, optional latitude/longitude, evidence and verification status. Bundled locations provide a fallback when database loading fails. The campus assets and GIS files include illustrative and provisional data. Check provenance before treating any point as real navigation.
- /community/feed, /friends, /messages, /messages/[conversationId], /profile and /profile/[profileId] are separate community views. Users discover profiles, send and accept requests, post to friends, tag friends, react, comment and report posts. Accepted friends can open direct conversations and create friend groups. Chat supports media, replies, reactions, edits, deletion, hide-for-me and read receipts. Notifications and unread counts are persistent.
- Profile details include community type, department, year or alumni set, bio, photo, hometown, interests, social link and date-of-birth visibility. The referral link records a relationship and awards the inviter FLN.
- /opportunities lists published opportunities with category and deadline information. /opportunities/[slug] shows eligibility, benefits and application/source links. Signed-in application clicks are recorded; external application completion is unknown. /articles and /articles/[slug] show published editorial content. /opportunities/submit accepts signed-in article or opportunity submissions into pending review.
- /leaderboard shows weekly activity standings. Scores use capped activity events and Lagos time. The weekly migration defines top-five rewards of 100, 70, 50, 30 and 10 FLN and a Saturday 23:50 payout boundary. Finalization is a database function; verify scheduling in the deployed environment.

## Administration

/admin routes to the workspace. /admin/[section] supports dashboard, users, opportunity, applications, community, campus, activities and settings. The workspace maps super_admin to all sections, opportunities_admin to publishing and apply clicks, community_admin to community and users, and platform_admin to campus, users and settings. All module admins can access dashboard and activities. Role management is reserved for super admins. User tools include invitation and suspension/restoration according to role. Community tools review reports and can remove posts after five distinct reports. Campus tools edit place metadata, photos, coordinates and evidence and support imports. Publishing tools manage opportunities, categories and articles, including review, publication and archival. Review external sources and deadlines before publishing. Apply-click records identify signed-in visitors and the opportunity at click time.

## Gameplay and rewards

The Missions & rewards panel requests get_game_state. Signed-in users with confirmed email and active accounts can claim daily check-in for 20 FLN and a daily question for 25 FLN. Question selection uses a per-user yearly ordering of 500 arithmetic questions and the Africa/Lagos date. Claims and purchases use request IDs and database functions. XP and FLN totals derive from the wallet ledger. Referrals award 100 FLN to the inviter. FLN means FutoLifeNaira, an in-app points balance with no cash value. Store items include cosmetics and ride tickets; purchases add inventory and ride use consumes tickets. Vehicle sessions and heartbeat functions manage shared fleet availability. Location discovery claims remain unavailable pending reviewed arrival data. Confirm actual world integration and deployed migrations before promising discovery rewards.

## Data relationships

Auth users own profiles. Friendships connect two profiles; posts own tags, hashtags, reactions and comments. Conversations have members and messages, with reads, reactions and per-profile hidden messages. Reports retain post context for moderation. Profile details, referrals, notifications and activity logs support discovery and administration. Opportunities reference categories, and apply clicks reference profiles and opportunities. Articles have independent publication state. Game challenges have answers and claims, wallet ledger entries account for changes, and store items connect inventory, purchases and ride uses. Fleet sessions connect players and vehicles. Weekly winner rows preserve rank and payout snapshots.

## Operations and open decisions

- Install Node.js 20.9+ and run npm install and npm run dev. Configure the public Supabase URL and publishable key using .env.local. Configure Auth callback URLs, email confirmation and production SMTP.
- Compare migration history with the target Supabase project before applying changes. README.md describes the linked CLI workflow. Verify Storage buckets, Realtime publication and scheduled leaderboard finalization in the target environment.
- Test guest exploration, signup and recovery, profile visibility, friend approval, feed and chat, moderation, publishing and external links, daily claims and retries, purchases and vehicle sessions on desktop and mobile.
- Confirm the campus dataset license, surveyed coordinates and evidence. The archive directories contain historical prototypes and are outside the active app flow.
- Before launch, decide retention periods, minimum age and child-consent handling, the legal operator and contact details, advertising consent and the process for data requests. Legal drafts below require operator and counsel review.

## Terms of use — draft for operator approval

FUTO Life provides a virtual campus, community features and information about opportunities. By creating an account or using the service, you agree to these terms. The service is independently operated unless an official affiliation is expressly stated.

Provide accurate account information and keep your credentials confidential. Use only your own account and tell the operator if you suspect unauthorized access. Email confirmation does not establish university membership.

Treat other people respectfully. Do not harass, threaten, impersonate others, distribute unlawful material, or use the service for spam or fraud. Share only content you have permission to use. Avoid disclosing another person's private information without permission. Administrators may review reports, remove content and suspend accounts for violations. Contact the operator to request a review of a moderation decision.

You retain ownership of your submissions. You permit FUTO Life to host, display and process them as needed to operate the features you choose. Editorial submissions enter review and may be edited for clarity or declined. Publication does not guarantee endorsement or compensation.

Opportunity listings are informational. Providers control eligibility, deadlines, applications and decisions. Confirm details with the provider before applying. Campus positions may be provisional and the virtual world is not an official navigation service.

FLN is an in-app points balance. It has no cash value and cannot be withdrawn or exchanged for money. Missions, referrals and weekly standings may award points. Store items and ride tickets use FLN under the rules shown in the app. Abusive activity may lead to review and correction of rewards.

Features may change or become temporarily unavailable. To the extent permitted by applicable law, the service is provided as available without a guarantee of uninterrupted access or accuracy. Nothing here limits rights that cannot legally be excluded. The operator will communicate material changes through the service and update the effective date.

For questions or appeals, contact [operator support email]. Operator: [legal name and address]. Effective date: [date].

## Privacy notice — draft for operator approval

[Legal operator name and address] operates FUTO Life and is responsible for personal information described here. Contact [privacy email] with questions or requests.

We collect account email and authentication information, profile details you choose to provide, friend relationships, posts, comments, messages and attachments, reports, notifications and referral records. We record game claims, purchases, balances, virtual vehicle activity, opportunity application clicks and activity events. Optional virtual position sharing allows nearby players to see your in-world position. Avoid sharing sensitive information in public-facing fields.

We use this information to provide accounts, profiles, social interaction, campus play, rewards, moderation and editorial services. Activity records support operational review and leaderboard scoring. Application clicks do not tell us whether an external application was submitted. We use information as needed to deliver the service, pursue legitimate operational interests and meet legal duties. Where consent is required, we will request it separately.

Signed-in users can discover basic profiles. Date of birth visibility follows the setting you choose. Posts are available to accepted friends and their author. Conversation participants can access conversation content. Administrators may review reports and relevant operational records. External opportunity sites have their own privacy practices.

Supabase provides authentication, database, storage and realtime services. Processing locations depend on project configuration. If advertising is enabled, Google and advertising partners may use cookies or similar identifiers for ad delivery and measurement. See https://policies.google.com/technologies/partner-sites and https://adssettings.google.com/ for information and choices. Required consent controls must be provided before applicable advertising processing.

We retain information for the period needed for the purposes described and applicable legal obligations. [Operator must specify retention periods and deletion procedures before publication.] You may request access, correction, deletion, restriction or other rights available under applicable law, and withdraw consent where processing relies on it. Contact the privacy address above. We may verify your identity before responding. You may also contact the Nigeria Data Protection Commission where applicable.

We will update this notice when practices change and communicate material changes through the service. Effective date: [date].

Legal review reference https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf . These drafts require confirmation of the operator, lawful bases, retention, international transfers, child handling and advertising practices before publication. The live /terms and /privacy pages contain separate existing copy.
## Database schema appendix

The following SQL captures table definitions and subsequent table alterations from every checked-in migration in chronological order. It is a historical schema record, including superseded constraints. Functions, policies, triggers, indexes, grants, storage configuration and seed data are defined in the named migration files. Apply the original migrations for a working database. This is not a dump of the deployed database.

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

alter table public.profiles enable row level security;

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

alter table public.campus_locations enable row level security;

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

alter table public.friendships enable row level security;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.posts enable row level security;

create table if not exists public.post_tags (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

alter table public.post_tags enable row level security;

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

alter table public.post_reactions enable row level security;

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.post_comments enable row level security;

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

alter table public.conversations enable row level security;

alter table public.conversation_members enable row level security;

alter table public.messages enable row level security;

```
### 202611020002_admin_campus_dashboard.sql
```sql
create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;

alter table public.campus_locations add column if not exists image_url text;

alter table public.campus_locations add constraint campus_locations_local_coordinates_pair
      check ((local_x is null and local_z is null) or (local_x is not null and local_z is not null));

alter table public.campus_locations add constraint campus_locations_verified_has_evidence
      check (position_status <> 'verified' or (jsonb_typeof(evidence)='array' and jsonb_array_length(evidence)>0));

alter table public.campus_locations add constraint campus_locations_verified_has_position
      check (position_status <> 'verified' or ((latitude is not null and longitude is not null) or (local_x is not null and local_z is not null)));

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

alter table public.referrals enable row level security;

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

alter table public.post_reports enable row level security;

```
### 202611020004_post_hashtags.sql
```sql
create table if not exists public.post_hashtags (
  post_id uuid not null references public.posts(id) on delete cascade,
  hashtag text not null check(char_length(hashtag) between 1 and 32),
  created_at timestamptz not null default now(),
  primary key(post_id,hashtag)
);

alter table public.post_hashtags enable row level security;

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

alter table public.message_reads enable row level security;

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

alter table public.notifications enable row level security;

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

alter table public.activity_logs enable row level security;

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

alter table public.profile_details enable row level security;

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

alter table public.message_reactions enable row level security;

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

alter table public.message_hidden_for_profiles enable row level security;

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

alter table public.game_challenges enable row level security;

alter table public.game_challenge_answers enable row level security;

alter table public.game_challenge_claims enable row level security;

alter table public.game_wallet_ledger enable row level security;

alter table public.game_progress enable row level security;

alter table public.game_store_items enable row level security;

alter table public.game_inventory enable row level security;

alter table public.game_purchases enable row level security;

alter table public.game_ride_uses enable row level security;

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

alter table public.campus_vehicle_fleet enable row level security;

alter table public.campus_vehicle_sessions enable row level security;

```
### 202611100002_expand_campus_shuttle_fleet.sql
```sql
create table if not exists public.campus_vehicle_schedule_state (
  singleton boolean primary key default true check(singleton),
  schedule_epoch timestamptz not null default now()
);

alter table public.campus_vehicle_schedule_state enable row level security;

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

alter table public.opportunity_categories enable row level security;

alter table public.opportunities enable row level security;

alter table public.articles enable row level security;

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

alter table public.opportunity_apply_clicks enable row level security;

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

alter table public.weekly_leaderboard_winners enable row level security;

```


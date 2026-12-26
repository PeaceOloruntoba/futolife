# UI data mapping

This mapping describes connected auth, community and Study Together flows plus remaining preview areas. No Supabase migrations were applied and no deployed database was inspected. The historical schema in `handoff.md` is the reference; verify the target project's policies, functions and Storage buckets before production rollout.

## Existing fields

| UI | Handoff model |
| --- | --- |
| Signup | Auth email and password; `profiles.display_name`, `member_type`, `department`, `year_of_study`, `alumni_set` |
| Referral input | Inviter code resolves a `referrals` relationship in the server callback. The user's own `profiles.referral_code` is a separate value. Referral attribution needs the server-only `SUPABASE_SERVICE_ROLE_KEY`. |
| Onboarding | Updates existing profile fields without replacing profile IDs, avatar or referral code; `profile_details` stores gender, date of birth, visibility, hometown, interests and social link |
| Settings | Profile edits use `profiles` / `profile_details`; non-profile preferences persist in Auth `user_metadata.futolife_ui_preferences` because the existing schema has no settings table |
| Gist composer | `posts.body`, `image_url`, `post_tags` and `post_hashtags` |
| Gist interactions | `post_reactions`, `post_comments`, `post_reports` |
| Friend discovery and requests | `profiles` and `friendships` |
| Direct and friend group chats | `conversations`, `conversation_members`, `messages`, `message_reads`, `message_reactions`, and `message_hidden_for_profiles`; attachments use `chat-images` and `chat-attachments` Storage buckets |
| Opportunities | Public directory/details and gated application visits use `opportunities`, `opportunity_categories`, and `opportunity_apply_clicks` |
| Articles | Public directory/details and signed-in submissions use `articles`, including section, author, cover URL and publication status |
| Admin | `profiles`, `user_roles`, `campus_locations`, `post_reports`, `activity_logs` and publishing tables |
| Leaderboard | `weekly_leaderboard_winners` for completed cycles; game ledger and progress provide reward history |
| Study Together | New isolated `study_squads`, `study_squad_members`, `study_squad_goals`, `study_squad_goal_completions`, and `study_focus_sessions` tables in `supabase/migrations/202612220001_study_together.sql`. Membership, goals, opt-in progress sharing, and focus timing are guarded by authenticated Postgres functions. |

Auth, settings, community posts, friend relationships, chats, moderation, articles and opportunities now read and write their mapped tables. Remaining sample content in other product areas is still local preview state.

## Decisions before integration

- Activities includes both history and campus events. History uses the existing activity-log concept. Event browsing, saving and administration are local previews because the handoff has no event table.
- Review and publication are separate actions. The preview records a review in its local activity log before enabling publication. The existing publishing statuses remain unchanged.
- Apply `supabase/migrations/202612220001_study_together.sql` only after checking the target Supabase migration state. It creates the new Study Together schema and RPCs without changing existing profile IDs or social tables.
- The handoff does not define tables for class schedules, focus-room calling, game preferences or notification preferences. Those remain separate implementation decisions.
- Comment reactions were mentioned in the product flow. The handoff lists post reactions and comments, but no comment-reaction table. Confirm whether to add one.
- Confirm how profile edits should interact with the existing virtual-campus position and reward features.

The AdminCommunity report queue reads and updates `post_reports` and removes posts through `posts`; editorial publishing and categories use the existing publishing tables. Other admin tools, event tools and some game features still include local previews. Comment reactions are not in the existing schema, so post comments currently have no reaction control. Study squads remain separate from friend group chats.

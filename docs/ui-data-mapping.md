# UI data mapping

The UI uses sample data and browser-local previews. No Supabase migrations were applied and no deployed database was inspected. The historical schema in `handoff.md` is the reference for this pass.

## Existing fields

| UI | Handoff model |
| --- | --- |
| Signup | Auth email and password; `profiles.display_name`, `member_type`, `department`, `year_of_study`, `alumni_set` |
| Referral input | Inviter code used to resolve a `referrals` relationship. The user's own `profiles.referral_code` is a separate value. |
| Onboarding | `profiles.bio` and `profile_details` fields for gender, date of birth, visibility, hometown, interests and social link |
| Gist composer | `posts.body`, `image_url`, `post_tags` and `post_hashtags` |
| Gist interactions | `post_reactions`, `post_comments`, `post_reports` |
| Opportunities | `opportunities` and `opportunity_categories`; application visits correspond to `opportunity_apply_clicks` |
| Articles | `articles`, including section, author, cover URL and publication status |
| Admin | `profiles`, `user_roles`, `campus_locations`, `post_reports`, `activity_logs` and publishing tables |
| Leaderboard | `weekly_leaderboard_winners` for completed cycles; game ledger and progress provide reward history |

The preview stores related rows in nested objects for display. Integration will translate these to individual table operations. Sample IDs and category keys are placeholders for database IDs.

## Decisions before integration

- Activities includes both history and campus events. History uses the existing activity-log concept. Event browsing, saving and administration are local previews because the handoff has no event table.
- Review and publication are separate actions. The preview records a review in its local activity log before enabling publication. The existing publishing statuses remain unchanged.
- Keep the existing database schema for this UI pass. No migrations were created.
- The handoff does not define tables for the new study squads, class schedules, focus rooms, video calls, game preferences or notification preferences. Decide which need cross-device persistence before adding tables.
- Comment reactions were mentioned in the product flow. The handoff lists post reactions and comments, but no comment-reaction table. Confirm whether to add one.
- Confirm how profile edits should interact with the existing virtual-campus position and reward features.

The admin workspace, submissions, reports and application-click tracking are UI previews. They do not send invitations, publish to the live site, change accounts, award points or record real applications.

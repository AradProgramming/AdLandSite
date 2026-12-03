# AdLand Supabase Bootstrap

This guide applies only to the dedicated AdLand Brand Engine project.

## Project

- Project ref: `xbjnhryecacpxbxfxibb`
- Region: Frankfurt (`eu-central-1`)
- Project URL: `https://xbjnhryecacpxbxfxibb.supabase.co`
- The browser client uses a publishable key from `assets/brand-engine-config.js`. It is not a service-role key.

## Database migrations

Apply the files under `supabase/migrations` in ascending order:

1. `202612020000_brand_engine_initial_schema.sql`
2. `202612020001_fix_owner_membership_rls.sql`
3. `202612020002_member_permissions.sql`
4. `202612020003_content_approval_workflow.sql`
5. `202612020004_verified_owner_identity.sql`
6. `202612020005_private_security_and_indexes.sql`

At the last verification, all six migrations were applied; nine Brand Engine public tables had Row Level Security enabled; the security advisor returned zero security warnings. The database was empty.

## Member-management function

- Function: `manage-brand-member`
- JWT verification: enabled.
- It uses server-side secrets from the Edge Function environment only.
- It verifies the caller's session and owner identity before membership and role changes.
- A request without an access token returned HTTP 401.

Do not place any service-role key, secret key, database password, or gateway token in this repository.

## Auth setup still required

The hosted project's Auth URL settings have not yet been confirmed. In the Supabase Dashboard for this project:

1. Open Authentication → URL Configuration.
2. Set Site URL to `https://aradprogramming.github.io/AdLandSite/brand-engine/`.
3. Add that same URL to Redirect URLs.
4. Keep email confirmation enabled.
5. The first owner visit uses the designated owner email. If no owner account exists, the page offers the owner-only activation path.
6. After owner activation, disable public sign-ups where appropriate; new members should be invited through the protected Edge Function.

Do not mark owner login or invitations as tested until a real verified browser session has been used.

## Data and backups

The database was empty at last verification, so no populated database export exists. Keep schema migrations in Git, and once data exists, export the database and Storage objects separately with SHA-256 manifests and a restore test. Never fabricate analytics, campaign or social metrics. Label every metric as manual or API-connected.

## Recovery

To recreate this backend, create a new dedicated Supabase project, update the project reference and public URL/key in configuration, apply migrations in order, deploy the Edge Function with JWT verification, configure Auth redirects, bootstrap the owner, and test every role against RLS. Do not reuse the unrelated legacy project.

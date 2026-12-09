# Supabase setup

The tracker requires a Supabase project with Email, Google and GitHub authentication. Use your own project when deploying a copy.

## Public configuration

Set the project URL and publishable key in `supabase-config.js`. A legacy anon key is also supported. Never put secret or service-role keys in browser code.

Apply `migrations/202612090001_journal_saves.sql`. It creates owner-only save policies and a revision-checked write function. The migration can safely run after an initial SQL Editor setup. Use new migration files for future schema changes.

## Authentication

Set the Auth Site URL to your production HTTPS origin. Allow that origin and any local development callback origins in URL Configuration.

Enable Email authentication and configure a production SMTP service before offering email links publicly. Store SMTP credentials only in the Supabase dashboard.

Create Google and GitHub OAuth applications and enable their Supabase providers. Use the callback URL supplied by Supabase in each provider's configuration. Keep provider secrets in Supabase. Complete Google's branding, privacy-policy and publishing requirements before public launch.

## Journal behavior

Sign-in opens Continue, New Save and Import without automatically creating a save. Continue reads the existing database save; it stays disabled when no save exists. New Save collects character name and starter. Import validates a backup. Replacing an existing save requires confirmation, and a failed write preserves the previous journal.

Each account has one private journal and a separate browser cache. Revision checks prevent an older device save from silently overwriting a newer one. Signed-out users cannot use the journal UI.

Version 1 backups remain supported. Version 2 includes inventory, badges and optional character names. Old backups without a name display “Trainer”.

## Verification

```sh
node tests/checks.js
node tests/cloud-checks.js
node tests/account-checks.js
```

These cover game-data consistency, rendering, inventory, save validation, cloud conflicts, the sign-in gate, save selection, overwrite cancellation and release-cache isolation. Cloud and account suites use a mock service. Verify actual email delivery, OAuth callbacks and a fresh-browser restore against your own configured project before release.

Official documentation:

- https://supabase.com/docs/reference/javascript/auth-signinwithotp
- https://supabase.com/docs/reference/javascript/auth-signinwithoauth
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/database/postgres/row-level-security

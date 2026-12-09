# LeafGreen accounts and cloud saves

## Project

Project `leafgreen-tracker` (`uvieizxwhoydhshunych`) is created in the existing Free organization, using Singapore (`ap-southeast-1`), and connected to `HyeAiden/leafgreen-tracker`. No paid plan is required by this implementation. The public URL and publishable key are configured in `supabase-config.js`.

The initial schema has been applied in this project’s SQL Editor. `migrations/202612090001_journal_saves.sql` records the same setup for GitHub deployment and can safely run again. It creates a separate `leafgreen_saves` table, owner-only row policies, and a revision-checked save function. It does not modify the FFTA project. Future schema updates should use new migration files. The current migration is idempotent so the first GitHub deployment can record it after the SQL Editor setup.

In the project's Connect dialog / API settings, copy the Project URL and **publishable** key into `supabase-config.js`:

```js
window.SUPABASE_CONFIG = Object.freeze({
  url: 'https://uvieizxwhoydhshunych.supabase.co',
  publishableKey: 'sb_publishable_...'
});
```

The legacy `anon` JWT is also supported. These keys are public browser configuration; authorization is enforced by database policies. Never use a secret key or service-role key in this file.

## Authentication

In Authentication → URL Configuration:

- Site URL: the final HTTPS tracker URL (use `http://127.0.0.1:8080/` during preview setup).
- Redirect allowlist: `http://127.0.0.1:8080/`, `http://localhost:8080/`, and the final HTTPS tracker root.
- Redirects return to the root path; the last tracker hash route is remembered in this browser.

Email is enabled. Site URL is currently `http://127.0.0.1:8080/`; the redirect allowlist includes this URL, `http://localhost:8080/`, and `https://leafgreen.hyeaiden.com/`. Change Site URL to the live HTTPS URL when publishing. The app uses email magic links, creates an account for new emails, and uses the SDK's PKCE flow. The link must be opened in the browser that requested it. Configure production SMTP before offering email sign-in publicly; Supabase's default email service has testing restrictions and rate limits.

For **Google**:

A separate Google Cloud project `LeafGreen Tracker` (`data-avatar-517216-q9`) was created for the setup. The owner completed Google OAuth configuration manually. Google is verified as **ENABLED** in Supabase. A live Google sign-in completed successfully from the preview, created an account save, and restored the saved catch progress from fresh storage on the separate `localhost` origin.

1. Create an OAuth web application in Google Cloud and configure its consent screen.
2. Set its authorized redirect URI to `https://uvieizxwhoydhshunych.supabase.co/auth/v1/callback` (copy the actual callback from the Supabase provider panel).
3. Enable Google in Supabase Authentication → Sign In / Providers and enter its client ID and secret there.
4. If Google is in testing mode, add the intended test users; prepare the consent screen for public use before launch.

For **GitHub**:

GitHub was enabled by the owner and independently verified as **ENABLED** in the Supabase providers list. A live GitHub authorization completed using only the `user:email` scope, returned to the preview, and successfully created its private cloud save. Signing out restored the separate guest save.

1. Create a GitHub OAuth App for this tracker.
2. Set its homepage to the tracker URL and its authorization callback to the callback shown by Supabase, normally `https://uvieizxwhoydhshunych.supabase.co/auth/v1/callback`.
3. Enable GitHub in Supabase Authentication → Sign In / Providers and enter its client ID and secret there.

Provider secrets stay in Supabase. The tracker never asks for a Google/GitHub password or repository permissions. The owner must complete credential creation and any provider consent screens.

## Save behavior

- All players sign in before accessing the journal. Signed-out routes stay behind a full-page sign-in screen.
- Signing in checks for the account's save without creating or modifying it. The entry screen always presents Continue, New Save and Import.
- Continue is disabled when no database row exists, or while the lookup is unavailable. Choosing it rereads and loads the database save.
- New Save asks for a character name (1–24 characters) and one of the three starters. It writes the run to the database before entering the walkthrough. Existing saves require overwrite confirmation.
- Import validates the selected file before prompting to overwrite an existing database save. Cancelling or a failed write keeps the current save intact. Successful imports open the journal directly.
- Character names are exported and synced inside version 2 progress JSON. Legacy backups remain supported; those without a name display “Trainer”. Starter choice controls rival parties and alternate-starter encounter gates. Journey kit no longer changes it.
- Each account has a separate local cache and one cloud journal covering walkthrough tasks, catches, inventory, badges and run identity. Old guest data is not automatically adopted or uploaded; an exported backup can be imported explicitly.
- Autosaves debounce for 600 ms and serialize writes. The database checks revisions atomically to avoid silently replacing a newer save from another device.
- Failed reads block onboarding actions and uploads. Failed replacement writes keep the previous run intact. Offline journey edits remain cached, and reconnect or “Check cloud progress” reconciles changes with explicit conflict choices.
- Sign-out immediately hides the journal and returns to sign-in. Account → Save menu returns to Continue / New Save / Import.
- The pinned Supabase browser SDK (`2.120.0`, MIT) loads from jsDelivr. If sign-in cannot load, the journal remains locked rather than offering guest access.

## Verification before release

Run from the repository root:

```sh
node tests/checks.js
node tests/cloud-checks.js
node tests/account-checks.js
```

Live database verification has passed for owner read/write, cross-account read/update isolation, stale revision rejection, anonymous table access and anonymous save-function access. It used synthetic users in a transaction that was rolled back. The preview successfully loads the configured Supabase client.

The cloud suite uses a mock service to check restore, conflict choices, concurrent edits, stale revisions, failed reads, invalid remote saves, disposed sessions, and revision-safe replacement writes. The account-entry suite checks required sign-in, non-mutating save lookup, disabled Continue, new-run setup, overwrite cancellation, import validation, network failures, stale revisions, sign-out, and all three sign-in request paths. It does not prove the external project has been configured.

Live Google and GitHub callbacks, initial cloud saves, fresh-storage cloud restore, return-route restoration, and sign-out isolation have passed. The current entry UI has been browser-reviewed for required sign-in, database Continue, starter setup, overwrite cancellation and removal of the Journey kit starter selector. Email is enabled; actual email delivery and a magic-link round trip remain untested. Offline behavior is covered by the mock suite. Before public release, confirm the Google audience/publishing status, production SMTP, the final Site URL and hosting deployment. Accounts with different verified email addresses keep separate journals, even if both belong to the same person.

Official references:

- https://supabase.com/docs/reference/javascript/auth-signinwithotp
- https://supabase.com/docs/reference/javascript/auth-signinwithoauth
- https://supabase.com/docs/reference/javascript/auth-onauthstatechange
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/auth/auth-smtp

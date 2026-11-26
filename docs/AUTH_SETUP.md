# Account access and student registration

The standalone `/sign-in` page has two account modes:

- **Log in**: existing email/password accounts.
- **Sign in**: new student registration, using the requested product terminology.

There is no student greeting, quick search, sidebar, bottom navigation, or shield/check icon on this page. The shared workspace shell is mounted only inside the protected `(workspace)` route group. URL paths are unchanged.

## Configure the database

1. Keep the existing appearance migration installed.
2. Apply `supabase/migrations/202610210001_student_registration.sql` once through the Supabase SQL Editor or your migration workflow. This preserves existing accounts and protected roles.
3. Configure the public Supabase project URL and publishable key using `.env.example`, and restart development or rebuild production.
4. Enable email/password signup in Supabase Auth. Keep the project's preferred email-confirmation setting.
5. In Auth URL Configuration, add the application's exact callback URL to the redirect allowlist. Locally this is `http://localhost:3000/auth/callback`; use the actual development port when different. Set the Site URL to the application's origin. Add the exact HTTPS callback URL when deploying.
6. Behind a reverse proxy, set server-only `PAYONEER_SITE_ORIGIN` to the canonical public origin, as described in the appearance setup guide.

With standard Supabase confirmation emails, signup uses the PKCE callback at `/auth/callback`. Open the link in the browser used to register so its verification cookie is available. Expired/invalid links return to account access. If the project disables email confirmation, a real returned session enters the protected workspace directly.

If a phone opens `localhost:3000` after confirmation, set **Authentication → URL Configuration → Site URL** to the deployed HTTPS origin and add its exact `/auth/callback` under **Redirect URLs**. Set `PAYONEER_SITE_ORIGIN` to the same origin on that host and redeploy. Check that the confirmation email template uses Supabase's verification link (`{{ .ConfirmationURL }}`). For an already-clicked email, try **Log in** on the deployed site first. Supabase may have verified the address before redirecting.

For duplicate-email handling, apply `supabase/migrations/202611270001_registration_email_check.sql` and configure `SUPABASE_SECRET_KEY` in the server environment before deploying this version. Use a Supabase backend secret key. Keep it out of client configuration and Git. Registration checks a normalized email against confirmed and pending accounts after validating the form. The lookup function is restricted to the service role.

## Registration data

Required: first name, last name, program, integer year level, email and password. Middle name and suffix are optional; blank values are saved as SQL NULL. Email/password remain in Supabase Auth. Full structured student details are stored in `payoneer_student_details`, with own-record read access only.

Programs are Civil Engineering, Computer Engineering, Electrical Engineering, Electronics Engineering and Mechanical Engineering. The Year dropdown displays ordinal labels but sends integers 1–5. The database column is `integer`, with the same range constraint.

The registration endpoint validates fields and checks migration readiness before calling Auth. An Auth insert trigger validates the fields again and atomically creates the structured details, display profile and **student** role. No admin/faculty role is accepted from request data or user metadata. Existing provisioned accounts without the registration marker are unchanged.

## Access boundaries

- Proxy refreshes sessions and redirects signed-out page requests to `/sign-in`, preserving safe internal destinations and refreshed cookies.
- The server workspace layout independently requires an active account with an assigned protected role. An unconfigured backend does not bypass login.
- Admin layout/API role checks and database/storage policies remain in place.
- Public account endpoints handle login, registration, confirmation and logout. Existing public published-banner reads remain public.
- Live booking at `/consultations` requires the third migration. Existing sample consultations stay in the practice workspace. See the [database setup guide](../supabase/README.md).

## Verification

Run `npm test`, `npm run typecheck` and `npm run build`. `tests/auth.test.ts` covers validation, integer years, role injection, registration preflight, disabled/unassigned accounts, route guards and safe confirmation/login redirects. In a development Supabase project, run `supabase/tests/registration_access.sql` for rollback-only checks of actual trigger/RLS behavior. Live registration and confirmation require the migration and the connected Auth/email configuration; the migration is not automatically applied by the app.

Implementation references: [Supabase signup API](https://supabase.com/docs/reference/javascript/auth-signup), [user-data triggers](https://supabase.com/docs/guides/auth/managing-user-data), and [server-side PKCE flow](https://supabase.com/docs/guides/auth/server-side/advanced-guide).

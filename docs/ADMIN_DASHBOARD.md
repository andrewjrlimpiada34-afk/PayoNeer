# Administrator workspace

Administrators have a dedicated workspace at `/admin`, separate from the student demo shell. It uses the existing black/orange identity on desktop and has administrator-specific bottom navigation on phones.

## Routes

- `/admin`: publishing overview, draft/published banner counts, saved revision count, published preview, and recent activity.
- `/admin/carousel`: existing draft/image/order/publication controls.
- `/admin/activity`: latest 50 saved publishing revisions, including actor attribution and Philippine timestamps.
- `/admin/account`: own profile photo and verified account/role details.

The default sign-in destination is `/`. Accounts with a protected active `admin` assignment are redirected from `/` to `/admin`. The administrator's student-preview link uses `/?view=student`; that flag changes the home destination only and grants no backend access.

## Access and data

With Supabase configured, the admin layout verifies the session, account state and protected admin role before rendering the workspace. `/api/admin/overview` independently performs the same checks before reading configuration/history, and returns `Cache-Control: private, no-store`. Existing mutation endpoints and database policies retain their authorization checks.

The overview uses `payoneer_carousel_config` and `payoneer_carousel_history` from the appearance migration. No new migration or privileged service key is required. See [appearance setup](APPEARANCE_SETUP.md) to provision the first admin account.

Workspace routes now require login, including `/admin`. Without backend configuration, the application returns to the standalone account page instead of opening a public local preview. Default fallback banners are identified separately from published banners. See [account access setup](AUTH_SETUP.md) for registration and route protection.

Account provisioning/approval, role assignment UI, consultation administration and broader audit/reporting workflows remain in the main implementation plan. The new history page concerns carousel publishing only.

## Verification

`tests/admin.test.ts` checks unauthenticated, non-admin and disabled-account denial; metadata role spoofing; private and bounded overview responses; database-error handling; admin home routing; and guarded layout behavior. Existing booking/appearance tests remain applicable. Live multi-account Supabase behavior requires verification with provisioned accounts.

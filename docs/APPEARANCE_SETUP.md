# Appearance and carousel setup

**Account access update:** Workspace routes now require an active signed-in account with an assigned role. See [account setup](AUTH_SETUP.md) for Log in / Sign in registration and the new migration. The browser-local studio below describes the original preview components; it is no longer exposed through an unauthenticated route.

The redesign preserves the student demo and its existing routes and browser-local academic records. It adds black/orange styling, profile-picture controls, an image carousel, and a carousel studio. No live database has been connected, migrated, reset, or overwritten.

## Use the local preview

```powershell
npm run dev
```

- Open `/settings` to upload a JPG/JPEG, PNG, or WebP profile image (5 MB maximum). Crop, zoom and reposition it before saving, or remove it to return to initials.
- The saved photo appears in the sidebar, header and your consultation messages. The reusable avatar component accepts faculty profile images when those records include an `avatarUrl`.
- Open `/admin/carousel` from the **Carousel studio** sidebar link. With no backend configured, it is explicitly a local preview rather than an authenticated administrator workspace.
- Add/edit up to 10 slides, replace images, set descriptive alternative text, add an optional button, and adjust image focus. Use drag/drop, arrow buttons, or display-order inputs to reorder.
- **Save draft** persists edits without changing the overview. **Publish local preview** updates the active slide snapshot shown on this browser's overview. Disabling/deleting every slide results in the fallback hero.
- Photos, banner images, drafts and published snapshots use IndexedDB, separately from the account-specific practice records. Existing consultations, tasks and profile preferences are preserved. Saving is atomic and checks a revision to detect stale editor tabs.
- Changes survive refresh on this browser/origin. Browser site-data deletion removes them; local publishing does not update other devices.

The carousel changes every six seconds, pauses on hover/focus/touch or manual navigation, provides previous/next and pagination buttons, supports horizontal swipes, and respects reduced motion and background-tab visibility. The play control resumes after manual pause when focus leaves the controls; reduced-motion preferences continue to suppress autoplay.

## Connect Supabase later

1. Use a development Supabase project and back it up according to the institution's procedures if it already holds data.
2. Apply `supabase/migrations/202610200001_appearance.sql` once using the SQL editor or your existing migration workflow. It creates only new `payoneer_*` tables/functions and two dedicated private buckets. Existing business tables are untouched. It deliberately does not create or reset consultation records.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`, using `.env.example` as the template. Restart development, or rebuild/redeploy a production installation so its public configuration is updated. No service-role key is required or used.
4. Create a test account through Supabase's administrative account tools. There is no public administrator registration or client-side role assignment.
5. For the first administrator, replace the placeholders below with that Auth user's actual UUID and name, then run the explicit role grant as a database owner:

```sql
insert into public.payoneer_profiles(id, display_name)
values ('REPLACE_WITH_AUTH_USER_UUID', 'Administrator name')
on conflict (id) do nothing;

insert into public.payoneer_user_roles(user_id, role)
values ('REPLACE_WITH_AUTH_USER_UUID', 'admin')
on conflict (user_id, role) do nothing;
```

6. Sign in at `/sign-in`. The account must have an active `admin` row and must not be disabled. Account metadata and request-body role claims never grant access.
7. Verify the role/storage integration tests below against the development project before real use. For live bookings, continue with the [booking migration](../supabase/README.md).

Do not change an existing database's unrelated authentication/role model blindly. If an institution already has canonical profiles/roles, map the server account lookup and migration helpers to that model during integration instead of maintaining conflicting role assignments.

## Stored data and permissions

| Resource | Purpose and access |
| --- | --- |
| `payoneer_profiles` | Display name, avatar reference and active-account state. Authenticated users may update their own public profile fields; privileged account-state fields are not writable through the client API. |
| `payoneer_user_roles` | Protected role assignments for student, researcher, faculty, adviser, professor and admin. Clients may read their own assignments; assignment changes require a trusted operator. |
| `payoneer_carousel_config` | Singleton draft, published snapshot and revision. Administrators read it; writes go through an authorized transactional function. |
| `payoneer_carousel_history` | Append-only saved snapshots with actor and revision, accessible to administrators. |
| `payoneer-avatars` | Private raster images. Active authenticated accounts can view profile images; only the owning account can insert/delete its image files. |
| `payoneer-carousel` | Private immutable banner files. Administrators upload and preview; non-admin readers can retrieve only files referenced by active published slides. |

`/api/admin/carousel` and its image-upload endpoint require a server-verified Auth user and an active protected admin assignment. The SQL function repeats the authorization check, validates content/images, locks the configuration row, verifies the expected revision and commits the new draft/published snapshot/history atomically. Draft saves never change the public snapshot. Live endpoints reject writes when the backend is absent; the local preview has no live administrative privileges.

`/api/profile/avatar` always derives the owner from the verified session, checks size and MIME signatures, writes a new immutable object, then updates the profile reference. A failed reference update removes the new upload and retains the existing reference. Successful replacements/removal attempt deletion of the previous avatar; failed storage cleanup can leave a private orphan object for later operational cleanup.

`/api/media/...` serves only detected raster content through storage RLS. It does not accept arbitrary remote image URLs. Authenticated data is not shared-cacheable. No privileged storage credentials are sent to the browser.

The source uses the existing Supabase clients plus session refresh in `src/proxy.ts`. Mutations verify the browser origin against the requested host. If a trusted reverse proxy rewrites the host/protocol, configure the canonical public `PAYONEER_SITE_ORIGIN` on the server; caller-supplied forwarded-host values do not grant access. The authorization approach follows [Supabase's server-side Auth guidance](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs) and [Storage access policies](https://supabase.com/docs/guides/storage/security/access-control).

## Verification

- `npm test` covers existing bookings, draft/publication isolation, fallback behavior, reordering, safe CTA destinations, image signatures/limits, crop geometry and server authorization/ownership boundaries with mocked backend responses.
- `npm run typecheck` and `npm run build` check the application and routes.
- After applying the migration to a development Supabase database, run `supabase/tests/appearance_access.sql` in the SQL editor. It performs rollback-only role/publication checks. It has not been run in this unconnected workspace.
- Live upload/session/database behavior requires that connected environment. Browser visual, gesture and file-picker checks require an available browser; HTTP and unit checks do not substitute for those interactions.

Banner objects remain immutable when slides are edited/deleted, so existing publications/history keep their images. An administrator should schedule deliberate cleanup of unreferenced banner objects under the institution's retention policy; automatic deletion is not performed during an editor save.

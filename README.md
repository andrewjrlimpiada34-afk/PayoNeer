# CEng PayoNeer

A responsive engineering consultation portal for Marinduque State University. Supabase powers account access, profile photos and administrator-managed banners. The student consultation workflow uses browser-local sample data.

## Run locally

Requires Node.js 22.12+ within the 22.x line, Node.js 24.x, or Node.js 26+, and npm. Verified here with Node.js 22.20.0.

```powershell
npm ci --include=dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use the Local URL printed by Next.js if that port is already occupied. To register and enter the workspace, follow the [account setup guide](docs/AUTH_SETUP.md).

```powershell
npm run typecheck
npm test
npm run build
npm start
```

`npm start` serves the production build after `npm run build`. Dependencies are pinned in `package.json` and `package-lock.json`; use `npm ci --include=dev` for reproducible development installs, including when your environment defaults to production.

## What is implemented

- Next.js App Router, React, strict TypeScript, Tailwind CSS, and Lucide icons.
- Responsive student workspace with a sidebar, mobile navigation, global faculty search, and sample updates.
- Dashboard with upcoming sessions, pending requests, tasks, faculty recommendations, and a week calendar.
- Faculty search/filtering, profile pages, availability explanations, and booking links.
- Individual request form with input validation, weekday time slots, local participant-conflict checks, and a waitlist path.
- Consultation list/detail pages, cancellation confirmation, sample discussion messages, and completed-session feedback.
- Task completion, profile preferences, preparation guides, and resettable browser-local sample state.
- Black/charcoal navigation with orange active text, neutral icons, warm off-white surfaces, and semantic availability colors.
- Cropped/repositionable profile photos, circular image avatars and initials fallback; browser-persistent local media storage.
- Image carousel with a dark left overlay, six-second autoplay, manual controls, swipe support, pause behavior, reduced-motion handling and a fallback.
- Administrator dashboard at `/admin` with publishing history and a carousel studio. Administrators can replace images, reorder and preview slides, save drafts and publish to the student dashboard.
- Prepared Supabase session/account integration, ownership-protected photo upload, administrator-gated publishing APIs, private storage policies and an additive SQL migration. These require backend setup before live use.

## Demo boundary

**Account access update:** `/sign-in` is a standalone Log in / Sign in (registration) page. Workspace routes now require an active signed-in account with an assigned role, including the local sample screens. See [account setup](docs/AUTH_SETUP.md) and apply the student-registration migration after the appearance migration. The consultation records remain browser-local samples after login.

The consultation workspace remains a **student demo behind login**. All sample faculty names, availability, consultations, and academic work are fictional. Sample consultation actions contact no faculty member. Account registration, profile photos and carousel publishing use the configured Supabase backend.

Requests, messages, profile edits, and task changes are stored under `payoneer.demo.v1` in browser local storage. A fresh workspace seeds dates relative to Philippine time at first load. Reset in Settings to refresh them. Browser-local records are device-specific and can be edited or cleared by the browser user. Use sample information only.

Local booking validation assumes 30-minute sample slots and checks this browser's student appointments. It does **not** guarantee cross-user faculty capacity, database concurrency, approval, or permissions. These must move to authorized server/database transactions before real usage.

Profile and banner images use a separate IndexedDB store locally, with independent draft/published snapshots. Photo and carousel changes do not replace consultation/task records. Academic document uploads, live faculty consultation management, recurring schedule editing, reschedule acceptance, PDF exports, group lobbies, thesis tracking, teaching modules and production notifications remain in the phased plan. Browser sample messages do not produce automated faculty replies.

## Backend configuration

Follow [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md) for required account configuration and student registration. [docs/APPEARANCE_SETUP.md](docs/APPEARANCE_SETUP.md) describes the base appearance migration and first-administrator provisioning. The new student-registration migration must be applied separately; the application does not apply migrations automatically.

Never put privileged service credentials in `NEXT_PUBLIC_` variables. The new appearance endpoints verify sessions, active account state, protected role assignments and ownership; SQL/storage policies repeat those boundaries. The broader consultation workflow still needs its own backend schema and transactional services. Adding credentials does not convert existing browser sample records into live academic records.

## Source layout

```text
src/app/                  Next.js routes, metadata, shared CSS
src/components/           Workspace shell, reusable UI, browser-demo provider
src/features/faculty/     Directory and faculty profile screens
src/features/consultations/ Request, list and detail screens
src/features/workspace/   Dashboard, tasks, resources and settings
src/features/admin/       Carousel editor with local/live adapters
src/features/account/     Sign-in and account/appearance controls
src/lib/                  Sample data, Philippine-time helpers, Supabase clients
src/services/             Local booking validation and sample record creation
src/types/                Shared domain types
supabase/                 Additive appearance migration and rollback-only access checks
docs/                     Implementation status and handover notes
```

The development/build scripts use Next.js's supported Webpack mode because the native SWC binary could not load in this Windows environment. Next.js can use its WebAssembly compiler fallback in this mode. No remote fonts are required for the application build.

## Next milestone

Verify registration and permissions in a development Supabase project, then connect faculty availability, student requests and faculty approval in one database-backed workflow with transactional conflict protection. Generated banner asset notes are in [docs/ASSET_PROVENANCE.md](docs/ASSET_PROVENANCE.md).

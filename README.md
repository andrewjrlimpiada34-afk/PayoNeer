# CEng PayoNeer

A responsive engineering consultation portal for Marinduque State University. Supabase powers account access, profile photos and administrator-managed banners. Faculty availability, student requests and faculty decisions are stored in Supabase. The dashboard also includes a practice workspace.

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
- Live 30-minute faculty slots, private student requests, faculty decisions and database-enforced reservation conflicts at `/consultations`.
- Practice request form with sample weekday time slots and a waitlist.
- Consultation list/detail pages, cancellation confirmation, sample discussion messages, and completed-session feedback.
- Task completion, profile preferences, preparation guides, and resettable browser-local sample state.
- Black/charcoal navigation with orange active text, neutral icons, warm off-white surfaces, and semantic availability colors.
- Cropped/repositionable profile photos, circular image avatars and initials fallback; browser-persistent local media storage.
- Image carousel with a dark left overlay, six-second autoplay, manual controls, swipe support, pause behavior, reduced-motion handling and a fallback.
- Administrator dashboard at `/admin` with publishing history and a carousel studio. Administrators can replace images, reorder and preview slides, save drafts and publish to the student dashboard.
- Prepared Supabase session/account integration, ownership-protected photo upload, administrator-gated publishing APIs, private storage policies and an additive SQL migration. These require backend setup before live use.

## Live bookings and practice records

Open **My consultations** on desktop or **Appointments** on mobile. Faculty, advisers and professors can publish future 30-minute slots. Students and researchers can choose a time, describe their concern and track the decision. A pending request holds the slot. Approval confirms it and a decline releases it. Participants can use **Refresh bookings** to see another account's changes.

The overview, sample faculty directory, tasks, discussions and sample consultation details use fictional data. The practice workspace starts with your account name and empty records. When you open the workspace, it clears old PayoNeer demo records from that browser and stores new practice records under `payoneer.demo.v2:<account-id>`. Practice records stay on the device and should contain sample information only.

## Backend configuration

Apply the migrations in order and configure Supabase Auth. Student registration uses a server-only secret key to check for existing accounts. Workspace access requires an active account with an assigned role. [Database setup and verification](supabase/README.md) | [Account setup](docs/AUTH_SETUP.md) | [Administrator provisioning](docs/APPEARANCE_SETUP.md)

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
supabase/                 Account, appearance and booking migrations and access checks
docs/                     Implementation status and handover notes
```

The development/build scripts use Next.js's supported Webpack mode because the native SWC binary could not load in this Windows environment. Next.js can use its WebAssembly compiler fallback in this mode. No remote fonts are required for the application build.

Default carousel banner assets are documented in the [asset notes](docs/ASSET_PROVENANCE.md).

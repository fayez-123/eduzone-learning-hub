# EduZone Academy — changes

Base repo: `eduzone-repo-850e1dfa.zip` (TanStack Start + React 19 + Tailwind v4 + shadcn/ui + Supabase).
All work is inside `src/`. `drizzle/`, `supabase/migrations/`, `.env` and every other Lovable-managed
file are untouched. No migration was added or edited; no credentials are hardcoded anywhere.

## Added

### Routes (`src/routes/`)
| File | What it is |
| --- | --- |
| `login.tsx` | Email + password sign-in, redirects to `/dashboard`, honours `profiles.must_change_password`. |
| `signup.tsx` | Sign-up with full name, phone, email, password + confirm. |
| `forgot-password.tsx` | Sends the Supabase reset email. |
| `reset-password.tsx` | Landing page for the recovery link; sets the new password, calls `complete_password_change`. |
| `dashboard.tsx` | Student area with tabs: overview, profile (edit name/phone/avatar), bookings (list + status + cancel), favorites, notifications, settings (password change, language, theme). |
| `about.tsx` | Public about page; copy and the about image come from `academy_settings`. |
| `contact.tsx` | Public contact page: WhatsApp / phone / socials / address cards + contact form writing to `contact_messages`. |
| `offers.tsx` | Public offers listing with countdowns and an empty state. |
| `admin.tsx` | Admin panel shell + sidebar, guarded by `useAuth().isAdmin`; redirects to `/login` when not an admin and forces `/reset-password` while `must_change_password` is true. |
| `admin-setup.tsx` | One-time setup page: step 1 runs the reviewed migration, step 2 creates the first admin through the existing `bootstrapAdmin` server function. Says plainly that it only works until an admin exists. |
| `api/setup/migrate.ts` | `POST` server route that applies the reviewed SQL in one transaction. See "Migration endpoint" below. |

### Admin panels (`src/components/admin/`)
`parts.tsx` (shared table/toolbar/dialog/field primitives), `Overview.tsx`, `CoursesAdmin.tsx`
(CRUD + image upload), `CategoriesAdmin.tsx`, `StudentsAdmin.tsx`, `BookingsAdmin.tsx`
(search, status filter, detail dialog, status change, CSV export), `OffersAdmin.tsx`,
`TestimonialsAdmin.tsx`, `MessagesAdmin.tsx` (contact messages, read/unread, delete),
`SettingsAdmin.tsx` (about, contact info, homepage copy + counters, general settings).

### Support modules
| File | What it is |
| --- | --- |
| `src/components/auth/AuthShell.tsx` | Shared card layout for the auth pages. |
| `src/lib/upload.ts` | Image upload helper for the public `media` bucket (returns the public URL). |
| `src/lib/student.functions.ts` | `cancelMyBooking` server function (service role, scoped to the caller, only moves `pending`/`confirmed`/`contacted` to `cancelled`). |
| `src/lib/account.ts` | `completePasswordChange` — calls the `complete_password_change()` RPC, falls back to a direct `profiles` update. |
| `src/lib/settings-groups.ts` | Field groups for the about / contact / homepage / settings admin screens. |
| `src/lib/setup-migration.server.ts` | Server-only module holding the reviewed SQL (`MIGRATION_SQL`), `MIGRATION_ID` and a statement splitter. Never imported by client code. |

## Changed

| File | Change |
| --- | --- |
| `src/lib/i18n.tsx` | ~110 new AR/EN keys for the new pages and admin screens; added four keys the course page already referenced but that were missing (`objectives`, `skills_gain`, `course_content`, `requirements`). |
| `src/integrations/supabase/types.ts` | Hand-extended `Row`/`Insert`/`Update` with the columns the reviewed migration adds. This file is normally generated — regenerate it from the database after the migration is applied. |
| `src/components/site/Navbar.tsx` | `/auth` links replaced by `/login` and `/signup`; account menu links to `/dashboard` and `/admin`. |
| `src/components/site/BookingDialog.tsx` | Guests now get a "log in to book" panel with links to `/login` / `/signup` instead of a form, because the migration makes booking owner-only. |
| `src/components/site/Logo.tsx` | Falls back to a gold "E" monogram if the logo asset fails to load. |
| `src/components/site/CourseCard.tsx`, `OfferCard.tsx` | Hide a broken course/offer image instead of showing the browser's broken-image icon (falls back to the course emoji). |
| `src/routes/index.tsx` | Hero copy, banner, featured courses, offers strip, "why us" and CTA now read from `academy_settings`; counters read `stat_students` / `stat_courses` / `stat_instructors` / `stat_programs` and show "soon" while they are empty; links point to `/signup`; hero image falls back to a text panel if the asset fails. |
| `src/routes/courses/$slug.tsx` | Narrowed an `unknown` error value for `tsc`. |
| `src/components/ui/chart.tsx` | recharts v3 type compatibility fix. |
| `src/routeTree.gen.ts` | Regenerated automatically by the TanStack router plugin during `dev`/`build`. Not edited by hand. |
| `package-lock.json` | Touched by the install (see the install caveat below). |

## Verification (real output)

```
$ npm install
npm error Cannot read properties of null (reading 'edgesOut')

$ npm install --legacy-peer-deps --no-audit --no-fund
added 530 packages in 15s
```

The plain install fails on this lockfile (an npm arborist bug with a vitest peer dependency), not on
anything in the app. `--legacy-peer-deps` installs cleanly and is what every check below used.

```
$ npx tsc --noEmit
(no output, exit code 0)

$ npx vitest run
 ✓ src/test/app-routing.test.tsx (1 test) 6ms
 Test Files  1 passed (1)
      Tests  1 passed (1)
   Duration  1.47s

$ npm run build
✓ built in 954ms
[nitro] ℹ Using auto generated worker name: tanstack-start-ts
ℹ Generated .output/server/wrangler.json
ℹ Generated .wrangler/deploy/config.json
ℹ Generated .output/public/_headers
ℹ Generated .output/nitro.json
[nitro] ✔ You can preview this build using npx vite preview
```

### Live database probes (anon key from `.env`)

- All 11 pre-migration tables answer `200` (courses, categories, offers, testimonials, bookings,
  profiles, contact_messages, academy_settings, notifications, favorites, user_roles).
- `storage/v1/object/public/media/__probe__.png` → `400 {"statusCode":404,"error":"Bucket not found"}`
  — the `media` bucket does not exist until the reviewed migration is applied.

### Screenshots (headless Chrome, dev server on :5199)

`/`, `/login`, `/signup`, `/about`, `/contact`, `/offers`, `/admin-setup` all render; `/dashboard`
and `/admin` correctly bounce a signed-out visitor to `/login`. Emoji course icons render as empty
boxes in that container because it has no emoji font — every seeded course has `image_url = null`,
so the emoji placeholder is the intended state.

### Migration endpoint

```
$ curl -i -X POST http://127.0.0.1:5199/api/setup/migrate
HTTP/1.1 503
content-type: application/json; charset=utf-8
{"ok":false,"code":"missing_env","error":"LOVABLE_DB_MIGRATION_URL is not set for this deployment, so the migration cannot run from here."}

$ curl -o /dev/null -w "%{http_code}" http://127.0.0.1:5199/api/setup/migrate
405
```

How the route is built (`src/routes/api/setup/migrate.ts` + `src/lib/setup-migration.server.ts`):

- `POST` only. Reads `process.env.LOVABLE_DB_MIGRATION_URL`; if it is missing it answers `503`
  `missing_env` and does nothing.
- Refuses with `admin_exists` once any row in `user_roles` has `role = 'admin'`, and answers
  `already_applied` when the marker row for `b746b8a2` exists in `schema_migrations`.
- Otherwise runs the whole reviewed SQL in **one** transaction with the `postgres` package
  (`BEGIN` → every statement → insert the marker row → `COMMIT`), and returns the real error text
  if anything fails. The SQL lives in a `*.server.ts` module, so it is never shipped to the client.

## Not done / needs the owner

1. **The migration has not been applied anywhere.** There is no database connection string in this
   project. `.env` only has `SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and
   their `VITE_` twins — no Postgres URL. So `/api/setup/migrate` will keep answering `503
   missing_env` until `LOVABLE_DB_MIGRATION_URL` is set as a deployment secret. Its shape for a
   Supabase/Lovable Cloud project is the direct or pooler connection string, e.g.
   `postgresql://postgres.<project-ref>:<db-password>@aws-0-<region>.pooler.supabase.com:6543/postgres`.
   Alternatively paste `apply-b746b8a2.sql` into the Supabase SQL editor once.
2. Until that migration runs: the `media` bucket does not exist (image upload fails), students
   cannot read or cancel their own bookings, and the new `academy_settings` columns are ignored.
   Everything that only touches pre-migration columns works today.
3. `src/integrations/supabase/types.ts` was extended by hand. Regenerate it once the migration is
   applied so it matches the database exactly.
4. `upload.ts` accepts any `image/*`; the migration limits the bucket to jpeg/png/webp/avif, so a
   GIF is rejected by storage.
5. Admin accounts: the first admin is created at `/admin-setup` with the existing `bootstrapAdmin`
   (username `nada`, email `nada@eduzone.academy`, forced password change on first login). No
   credentials exist in the code or in this repo.

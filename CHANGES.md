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

Re-run after the connection-string change: `npx tsc --noEmit` exit 0 with no output, `npm run build`
succeeded again (`.output/nitro.json`, `.output/public/_headers`, `.wrangler/deploy/config.json`
generated).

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
$ curl -X POST http://127.0.0.1:5199/api/setup/migrate          # no connection string set
{"ok":false,"code":"missing_env","error":"No database connection string is set for this deployment. Looked for SUPABASE_DB_URL, LOVABLE_DB_MIGRATION_URL, DATABASE_URL; the migration cannot run from here.","checked":["SUPABASE_DB_URL","LOVABLE_DB_MIGRATION_URL","DATABASE_URL"]}
HTTP 503

# same endpoint with one variable set to an unreachable host, once per variable name
$ SUPABASE_DB_URL='postgresql://u:p@127.0.0.1:5599/postgres?sslmode=require' npm run dev ...
{"ok":false,"code":"failed","error":"connect ECONNREFUSED 127.0.0.1:5599","connection_env":"SUPABASE_DB_URL"}
HTTP 500
$ LOVABLE_DB_MIGRATION_URL='...same...' -> {"connection_env":"LOVABLE_DB_MIGRATION_URL"} HTTP 500
$ DATABASE_URL='...same...'             -> {"connection_env":"DATABASE_URL"}             HTTP 500

$ curl -o /dev/null -w "%{http_code}" http://127.0.0.1:5199/api/setup/migrate
405
```

How the route is built (`src/routes/api/setup/migrate.ts` + `src/lib/setup-migration.server.ts`):

- `POST` only. Resolves the connection string from the first of `SUPABASE_DB_URL` (the reserved
  secret Lovable populates for the built-in backend), then `LOVABLE_DB_MIGRATION_URL`, then
  `DATABASE_URL`. With none set it answers `503` `missing_env` naming all three and does nothing.
  Every response says which variable it used (`connection_env`).
- A `?sslmode=require` suffix is fine: the postgres client reads sslmode from the connection string
  and negotiates TLS, so Supabase pooler URLs work as they are.
- Refuses with `admin_exists` once any row in `user_roles` has `role = 'admin'`, and answers
  `already_applied` when the marker row for `b746b8a2` exists in `schema_migrations`.
- Otherwise runs the whole reviewed SQL in **one** transaction with the `postgres` package
  (`BEGIN` → every statement → insert the marker row → `COMMIT`), and returns the real error text
  if anything fails. The SQL lives in a `*.server.ts` module, so it is never shipped to the client.

## Not done / needs the owner

1. **The migration has not been applied anywhere** — only because it cannot be run from this
   machine: `.env` has `SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and their
   `VITE_` twins, and no database connection string of any kind. It does not need one added by hand:
   Lovable populates the reserved secret `SUPABASE_DB_URL` for the built-in backend, which the route
   now reads first, so on a deployed Lovable project `/admin-setup` step 1 should work with nothing
   to configure. If the deployment has no `SUPABASE_DB_URL`, add `LOVABLE_DB_MIGRATION_URL` or
   `DATABASE_URL` with a direct or pooler connection string
   (`postgresql://postgres.<project-ref>:<db-password>@aws-0-<region>.pooler.supabase.com:6543/postgres`).
   Pasting `apply-b746b8a2.sql` into the Supabase SQL editor once is the alternative.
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

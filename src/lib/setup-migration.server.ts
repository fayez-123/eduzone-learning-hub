/**
 * Server-only: the reviewed, idempotent gap-closing migration for EduZone Academy.
 *
 * Kept out of the client bundle by the .server.ts suffix. It is applied once by
 * POST /api/setup/migrate, which is itself inert as soon as an admin exists.
 *
 * Source of truth: drizzle/migrations are still managed by Lovable, so this file
 * ships the additive statements that were reviewed separately instead of editing
 * them by hand.
 */
export const MIGRATION_ID = "2026-12-09_gap_closing_b746b8a2";

export const MIGRATION_SQL = String.raw`
-- =============================================================================
-- EduZone Academy — gap-closing migration
--
-- Apply AFTER 0000_migration.sql, 0001_media_policies.sql and
-- 0002_content_fields_and_admin_bootstrap.sql.
--
-- This does not replace those files and does not touch drizzle's snapshot. It
-- only adds what is missing and tightens the two policies that are too loose.
-- Written to be idempotent: running it twice is safe.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. profiles — email, UI preferences, and a guard for must_change_password
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists email  text,
  add column if not exists locale text not null default 'ar',
  add column if not exists theme  text not null default 'system';

-- backfill email from auth so the admin list can show it without a service key
update public.profiles p
   set email = u.email
  from auth.users u
 where u.id = p.id
   and (p.email is null or p.email = '');

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_locale_check') then
    alter table public.profiles
      add constraint profiles_locale_check check (locale in ('ar','en'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_theme_check') then
    alter table public.profiles
      add constraint profiles_theme_check check (theme in ('light','dark','system'));
  end if;
end $$;

-- Same trigger as 0002, plus the email and the bootstrap flag from metadata.
-- Still no "first user becomes admin" — that rule from 0000 is deliberately gone.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email, must_change_password)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    new.email,
    coalesce((new.raw_user_meta_data ->> 'must_change_password')::boolean, false)
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role) values (new.id, 'student')
  on conflict do nothing;

  return new;
end $$;

-- A student may edit their own profile but may not clear their own
-- must_change_password flag. Admins, server contexts (service role / SQL
-- editor) and the RPC below may.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
as $$
begin
  if public.has_role(auth.uid(), 'admin')
     or auth.uid() is null
     or coalesce(current_setting('edu.bypass_profile_guard', true), '') = 'on' then
    return new;
  end if;

  new.id := old.id;
  new.must_change_password := old.must_change_password;
  return new;
end $$;

drop trigger if exists trg_profiles_guard on public.profiles;
create trigger trg_profiles_guard
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Called by the app right after supabase.auth.updateUser({ password }) resolves.
create or replace function public.complete_password_change()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  perform set_config('edu.bypass_profile_guard', 'on', true);

  update public.profiles
     set must_change_password = false
   where id = auth.uid();
end $$;

revoke all on function public.complete_password_change() from public;
grant execute on function public.complete_password_change() to authenticated;

-- -----------------------------------------------------------------------------
-- 2. categories — an active flag so empty categories can be hidden
-- -----------------------------------------------------------------------------
alter table public.categories
  add column if not exists is_active  boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists categories_touch on public.categories;
create trigger categories_touch
  before update on public.categories
  for each row execute function public.touch_updated_at();

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select to anon, authenticated using (is_active);

-- -----------------------------------------------------------------------------
-- 3. courses — the detail fields that have no home yet
-- 0002 already provides intro, objectives, skills, content(text), faq, learn,
-- audience. These are the ones still missing:
--   required experience, a bulleted curriculum, currency, a week count.
-- -----------------------------------------------------------------------------
alter table public.courses
  add column if not exists required_experience_ar text,
  add column if not exists required_experience_en text,
  add column if not exists curriculum_ar text[] not null default '{}',
  add column if not exists curriculum_en text[] not null default '{}',
  add column if not exists duration_weeks int,
  add column if not exists currency text not null default 'EGP';

comment on column public.courses.content_ar is 'Long-form curriculum prose. Use curriculum_ar for the bulleted lesson list.';

-- -----------------------------------------------------------------------------
-- 4. offers — promo code, ordering, updated_at
-- start/end, is_active, package, show_countdown already exist.
-- -----------------------------------------------------------------------------
alter table public.offers
  add column if not exists promo_code  text,
  add column if not exists sort_order  int not null default 0,
  add column if not exists updated_at  timestamptz not null default now();

create index if not exists offers_code_idx on public.offers (lower(promo_code));

drop trigger if exists offers_touch on public.offers;
create trigger offers_touch
  before update on public.offers
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 5. testimonials — English copy, avatar, ordering, optional course link
-- content (Arabic) stays as-is; content_en is the English column.
-- -----------------------------------------------------------------------------
alter table public.testimonials
  add column if not exists content_en  text,
  add column if not exists avatar_url  text,
  add column if not exists sort_order  int not null default 0,
  add column if not exists course_id   uuid references public.courses(id) on delete set null,
  add column if not exists updated_at  timestamptz not null default now();

create index if not exists testimonials_course_idx on public.testimonials (course_id);

drop trigger if exists testimonials_touch on public.testimonials;
create trigger testimonials_touch
  before update on public.testimonials
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 6. bookings — real FK, the chosen package, and student-side updates
-- The status enum stays as it is (pending is the "new" state). Recreating an
-- enum would rewrite every existing row for no functional gain.
-- -----------------------------------------------------------------------------
alter table public.bookings
  add column if not exists package_key     text,
  add column if not exists package_label_ar text,
  add column if not exists package_label_en text;

-- NOT VALID: existing rows with a user_id that is no longer in auth.users are
-- kept, but every new row is checked.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_user_id_fkey') then
    alter table public.bookings
      add constraint bookings_user_id_fkey
      foreign key (user_id) references auth.users(id) on delete set null not valid;
  end if;
end $$;

create index if not exists bookings_created_at_idx on public.bookings (created_at desc);

-- Requirement: booking needs a login. The anon insert from 0000 is removed.
drop policy if exists "anyone books" on public.bookings;

drop policy if exists "auth books own" on public.bookings;
create policy "auth books own" on public.bookings
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and payment_status = 'unpaid'
    and internal_notes is null
  );

-- The admin still needs to be able to enter a walk-in booking by hand.
drop policy if exists "admin insert bookings" on public.bookings;
create policy "admin insert bookings" on public.bookings
  for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

-- Students could read their own bookings but not touch them at all. Give them
-- the ability to cancel or correct contact details, and lock everything that
-- decides money or access.
drop policy if exists "own bookings update" on public.bookings;
create policy "own bookings update" on public.bookings
  for update to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'))
  with check (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create or replace function public.guard_booking_update()
returns trigger
language plpgsql
as $$
begin
  if public.has_role(auth.uid(), 'admin') or auth.uid() is null then
    return new;
  end if;

  new.user_id        := old.user_id;
  new.course_id      := old.course_id;
  new.offer_id       := old.offer_id;
  new.internal_notes := old.internal_notes;
  new.payment_status := old.payment_status;
  new.created_at     := old.created_at;

  if new.status is distinct from old.status then
    if old.status in ('pending', 'confirmed', 'contacted') and new.status = 'cancelled' then
      null;  -- allowed
    else
      new.status := old.status;
    end if;
  end if;

  return new;
end $$;

drop trigger if exists bookings_guard on public.bookings;
create trigger bookings_guard
  before update on public.bookings
  for each row execute function public.guard_booking_update();

-- -----------------------------------------------------------------------------
-- 7. contact_messages — subject, admin notes, updated_at
-- -----------------------------------------------------------------------------
alter table public.contact_messages
  add column if not exists subject     text,
  add column if not exists admin_notes text,
  add column if not exists updated_at  timestamptz not null default now();

drop trigger if exists contact_messages_touch on public.contact_messages;
create trigger contact_messages_touch
  before update on public.contact_messages
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 8. academy_settings — name, logo, phone, about image, hours, SEO
-- hero/about/mission/vision/values/address/building/gallery/CTA/banner and the
-- section titles already exist from 0002.
-- -----------------------------------------------------------------------------
alter table public.academy_settings
  add column if not exists academy_name_ar   text,
  add column if not exists academy_name_en   text,
  add column if not exists logo_url          text,
  add column if not exists favicon_url       text,
  add column if not exists phone             text,
  add column if not exists about_image_url   text,
  add column if not exists working_hours_ar  text,
  add column if not exists working_hours_en  text,
  add column if not exists meta_title_ar     text,
  add column if not exists meta_title_en     text,
  add column if not exists meta_description_ar text,
  add column if not exists meta_description_en text,
  add column if not exists updated_by        uuid references auth.users(id) on delete set null;

update public.academy_settings
   set academy_name_ar = coalesce(academy_name_ar, 'EduZone Academy'),
       academy_name_en = coalesce(academy_name_en, 'EduZone Academy'),
       phone           = coalesce(phone, whatsapp)
 where id = 1;

drop trigger if exists academy_settings_touch on public.academy_settings;
create trigger academy_settings_touch
  before update on public.academy_settings
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 9. notifications — kind, link, read timestamp
-- -----------------------------------------------------------------------------
alter table public.notifications
  add column if not exists kind    text not null default 'system',
  add column if not exists link    text,
  add column if not exists read_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notifications_kind_check') then
    alter table public.notifications
      add constraint notifications_kind_check
      check (kind in ('system','booking','offer','account'));
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 10. Storage — create the bucket 0001 assumes, and let the public read it
-- 0001 only grants admins access to bucket 'media' and never creates the
-- bucket. Without the bucket, uploads fail; without a public read policy, a
-- private bucket serves no images to visitors.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880,
        array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update
  set public             = true,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read media" on storage.objects;
create policy "public read media" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');

-- Folder convention inside the one bucket (enforced by the app):
--   media/courses/<course-id>/cover.webp
--   media/offers/<offer-id>/banner.webp
--   media/academy/logo.webp
--   media/academy/building.webp
--   media/academy/about/<n>.webp
--   media/testimonials/<id>.webp

commit;

-- =============================================================================
-- Verification (run separately, read-only)
-- =============================================================================
-- select table_name, count(*) from information_schema.columns
--  where table_schema='public' group by 1 order by 1;
-- select id, public from storage.buckets where id='media';
-- select policyname, cmd, roles from pg_policies where schemaname='public' order by tablename, policyname;
`;

function stripComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ");
}

/**
 * Splits a SQL script into single statements, respecting single quotes, double
 * quotes, dollar-quoted bodies ($$ ... $$) and comments. BEGIN/COMMIT from the
 * script itself are dropped: the caller wraps everything in one transaction.
 */
export function splitSqlStatements(input: string): string[] {
  const out: string[] = [];
  let buf = "";
  let i = 0;
  const n = input.length;
  while (i < n) {
    const ch = input[i];
    const next = input[i + 1];
    if (ch === "-" && next === "-") {
      const nl = input.indexOf("\n", i);
      const end = nl === -1 ? n : nl;
      buf += input.slice(i, end);
      i = end;
      continue;
    }
    if (ch === "/" && next === "*") {
      const close = input.indexOf("*/", i + 2);
      const end = close === -1 ? n : close + 2;
      buf += input.slice(i, end);
      i = end;
      continue;
    }
    if (ch === "'") {
      let j = i + 1;
      while (j < n) {
        if (input[j] === "'" && input[j + 1] === "'") {
          j += 2;
          continue;
        }
        if (input[j] === "'") {
          j += 1;
          break;
        }
        j += 1;
      }
      buf += input.slice(i, j);
      i = j;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < n) {
        if (input[j] === '"' && input[j + 1] === '"') {
          j += 2;
          continue;
        }
        if (input[j] === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      buf += input.slice(i, j);
      i = j;
      continue;
    }
    if (ch === "$") {
      const match = /^\$[A-Za-z_]*\$/.exec(input.slice(i));
      if (match) {
        const tag = match[0];
        const close = input.indexOf(tag, i + tag.length);
        const end = close === -1 ? n : close + tag.length;
        buf += input.slice(i, end);
        i = end;
        continue;
      }
    }
    if (ch === ";") {
      out.push(buf);
      buf = "";
      i += 1;
      continue;
    }
    buf += ch;
    i += 1;
  }
  if (buf.trim()) out.push(buf);
  return out
    .map((statement) => statement.trim())
    .filter((statement) => stripComments(statement).trim().length > 0)
    .filter((statement) => !/^(begin|commit|rollback)$/i.test(stripComments(statement).trim()));
}

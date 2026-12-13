-- EduZone Academy — bind admin authorization to Nada's verified account (2026-12-13)
--
-- Owner action, run once in Supabase -> SQL Editor AFTER confirming the address
-- (Fayez confirmed nada@eduzone.academy on 13 Dec 2026).
--
-- Why: every admin policy in the project (bookings, courses, categories, offers,
-- testimonials, contact messages, settings, media, profiles, roles) asks
-- public.has_role(auth.uid(), 'admin'). Today that is true for any account that
-- happens to hold an admin row. This redefinition makes it true only for the
-- verified account, so the database boundary agrees with the app boundary even
-- if another admin row ever appears.
--
-- Behaviour for every other role ('student') is unchanged. Nothing is deleted,
-- no user or role row is modified, and nothing depends on this file for the app
-- to work: it narrows admin access, it never grants it.
--
-- Verify before running:
--   select u.email, r.role from public.user_roles r join auth.users u on u.id = r.user_id
--    where r.role = 'admin';
-- Expect exactly one row, nada@eduzone.academy. If it shows anything else, stop.

begin;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.user_roles r
     where r.user_id = _user_id
       and r.role = _role
       and (
         _role <> 'admin'
         or exists (
           select 1
             from auth.users u
            where u.id = r.user_id
              and lower(u.email) = 'nada@eduzone.academy'
         )
       )
  )
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

commit;

-- Verify after running (must return t for Nada, f for any other account):
--   select public.has_role(id, 'admin')
--     from auth.users where lower(email) = 'nada@eduzone.academy';

-- Rollback (restores the original, role-only definition):
--   create or replace function public.has_role(_user_id uuid, _role public.app_role)
--   returns boolean language sql stable security definer set search_path = public as $$
--     select exists (select 1 from public.user_roles where user_id=_user_id and role=_role)
--   $$;
--   revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
--   grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

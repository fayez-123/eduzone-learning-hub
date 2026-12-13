-- EduZone Academy — enforce a single admin identity (2026-12-13)
--
-- Run once in Supabase -> SQL Editor (owner action). Idempotent and reversible.
-- If more than one admin account exists, this statement fails and changes
-- nothing: that is the signal to remove the extra admin first.
--
-- After it exists, at most one row with role = 'admin' can be present in
-- public.user_roles, so every admin RLS policy in the project (bookings,
-- courses, offers, messages, settings, media) resolves to that one account.

create unique index if not exists user_roles_single_admin
  on public.user_roles (role)
  where role = 'admin';

-- Undo:
--   drop index if exists public.user_roles_single_admin;

-- ============================================================================
-- Mindspace — Simple 1-step Email + Password Auth (idempotent)
-- ----------------------------------------------------------------------------
-- Run this ONCE in the Supabase SQL editor. Safe to re-run anytime.
--
-- What it does:
--   1. Removes the invite-only allowlist lock (`enforce_signup_allowlist`) so
--      anyone can create an account directly with Email + Password.
--   2. Unlocks `public.is_approved()` and `public.my_access_status()` for every
--      signed-in user (all tables still enforce `auth.uid() = user_id` RLS, so
--      each user only ever sees and edits their own canvases).
--   3. Auto-confirms new accounts on insert (`email_confirmed_at = now()`) and
--      confirms any existing unconfirmed users — so sign-up logs in immediately
--      without email verification links or localhost redirect headaches.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Remove the invite-only signup blocker on auth.users.
drop trigger if exists enforce_signup_allowlist on auth.users;

-- 2. Auto-confirm email on every new signup so 1-step Sign Up logs right in.
create or replace function public.auto_confirm_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  return new;
end;
$$;

drop trigger if exists auto_confirm_auth_user_trg on auth.users;
create trigger auto_confirm_auth_user_trg
  before insert on auth.users
  for each row
  execute function public.auto_confirm_auth_user();

-- Confirm any pre-existing unconfirmed accounts right away.
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now()),
    updated_at = now()
where email_confirmed_at is null;

-- 3. Make every authenticated account approved while preserving per-user RLS.
create or replace function public.is_approved()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select auth.uid() is not null
$$;

create or replace function public.my_access_status()
returns text
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  is_owner_row boolean := false;
begin
  if auth.uid() is null then
    return 'anon';
  end if;

  if to_regclass('public.allowlist') is not null then
    execute $q$
      select exists (
        select 1 from public.allowlist a
        where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
          and a.role = 'owner'
      )
    $q$ into is_owner_row;
    if is_owner_row then
      return 'owner';
    end if;
  end if;

  return 'approved';
end;
$$;

grant execute on function public.is_approved() to anon, authenticated;
grant execute on function public.my_access_status() to anon, authenticated;

notify pgrst, 'reload schema';

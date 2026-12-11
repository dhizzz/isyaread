-- One profile per account (brief §17), created by a trigger when Supabase Auth adds the user (decision U32).
-- F1-08 only needs the name shown in the header. The settings columns from brief §17 (preferred_system,
-- dominant_hand, timezone, theme) arrive with the account page that edits them.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 100),
  created_at timestamptz not null default now()
);

-- RLS in the same migration as the table (brief §17).
alter table public.profiles enable row level security;

-- Explicit grants, whatever defaults this project gives new tables (Supabase "Securing your API"):
-- anon gets nothing, and a signed-in user may only read. Writes come from the trigger below.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy profiles_read_own
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Runs as the table owner so it can write past RLS. An empty search_path makes every name below fully qualified.
-- The name is trimmed to the column limit, and a blank name is stored as null, so the insert can never fail and block
-- a sign-up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    left(nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')), ''), 100)
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts made before this migration ran, such as a first test login, get their row too.
insert into public.profiles (user_id, display_name)
select
  id,
  left(nullif(btrim(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name')), ''), 100)
from auth.users
on conflict (user_id) do nothing;

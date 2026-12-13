-- Sign reports (brief §12 "Kamus", §17 `sign_reports` and `reportSign`, F3-04). Guests may report too, so user_id may
-- be empty. A signed-in user's reports go with the account (`on delete cascade`, brief §18 promise 4), and every
-- report is kept 12 months at most (brief §18 "Inventaris data").
--
-- Same access pattern as create_progress: RLS on, a signed-in user may read only their own reports, anon gets
-- nothing, and only the server writes, through report_sign with the secret key (role service_role).

create table public.sign_reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete cascade,
  sign_slug  text not null check (sign_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(sign_slug) <= 64),
  reason     text not null check (reason in ('wrong_shape', 'wrong_region', 'broken_video', 'other')),
  note       text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

-- The rate limit counts recent reports per account, and per hour for all guests together.
create index sign_reports_user_created on public.sign_reports (user_id, created_at);
create index sign_reports_guest_created on public.sign_reports (created_at) where user_id is null;

alter table public.sign_reports enable row level security;
revoke all on table public.sign_reports from anon, authenticated;
grant select on table public.sign_reports to authenticated;
grant select, insert, delete on table public.sign_reports to service_role;
create policy sign_reports_read_own on public.sign_reports for select to authenticated
  using ((select auth.uid()) = user_id);

-- Saves one report unless the hour's limit is reached (Q11): p_user_limit reports per account, or, for guests
-- (p_user_id null), p_guest_limit reports shared by all guests, so no IP address is stored. Returns false when the
-- limit is reached. A transaction lock per account (one for all guests) keeps two requests from both passing the count.
-- Reports older than 12 months are removed on the way.
create function public.report_sign(
  p_user_id uuid,
  p_sign_slug text,
  p_reason text,
  p_note text,
  p_user_limit integer,
  p_guest_limit integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  recent integer;
begin
  perform pg_advisory_xact_lock(hashtext('sign_reports:' || coalesce(p_user_id::text, 'guest')));

  delete from public.sign_reports where created_at < now() - interval '12 months';

  select count(*) into recent
  from public.sign_reports r
  where r.created_at > now() - interval '1 hour'
    and (case when p_user_id is null then r.user_id is null else r.user_id = p_user_id end);

  if recent >= (case when p_user_id is null then p_guest_limit else p_user_limit end) then
    return false;
  end if;

  insert into public.sign_reports (user_id, sign_slug, reason, note)
  values (p_user_id, p_sign_slug, p_reason, coalesce(p_note, ''));
  return true;
end;
$$;

-- exportMyData now includes the account's reports. Same body as in create_progress, plus sign_reports.
create or replace function public.export_my_data(p_user_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where p.user_id = p_user_id),
    'lesson_progress', coalesce((select jsonb_agg(to_jsonb(t) order by t.lesson_slug) from public.lesson_progress t where t.user_id = p_user_id), '[]'::jsonb),
    'sign_marks', coalesce((select jsonb_agg(to_jsonb(t) order by t.sign_slug) from public.sign_marks t where t.user_id = p_user_id), '[]'::jsonb),
    'quiz_attempts', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.quiz_attempts t where t.user_id = p_user_id), '[]'::jsonb),
    'quiz_answers', coalesce((select jsonb_agg(to_jsonb(t) order by t.attempt_id, t.id) from public.quiz_answers t where t.user_id = p_user_id), '[]'::jsonb),
    'review_items', coalesce((select jsonb_agg(to_jsonb(t) order by t.sign_slug) from public.review_items t where t.user_id = p_user_id), '[]'::jsonb),
    'guest_merges', coalesce((select jsonb_agg(to_jsonb(t) order by t.merged_at) from public.guest_merges t where t.user_id = p_user_id), '[]'::jsonb),
    'sign_reports', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.sign_reports t where t.user_id = p_user_id), '[]'::jsonb)
  );
$$;

revoke execute on function public.report_sign(uuid, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.report_sign(uuid, text, text, text, integer, integer) to service_role;
-- create or replace keeps the grants export_my_data already has.

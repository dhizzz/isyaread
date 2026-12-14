-- Learning progress of signed-in accounts (brief §12 and §17, F2-04). Every table here keeps rows of one user only,
-- removed with the account by `on delete cascade`.
--
-- Access pattern (brief §17 "Pola aturan akses"): RLS on every table, in this same migration. A signed-in user may
-- read only their own rows; anon gets nothing. Nobody writes through the Data API with a user's token: the server
-- writes through the functions below with the secret key (role service_role), always for the user id taken from
-- verified claims. Grants are written out because the defaults for new tables can differ between projects.

alter table public.profiles
  add column timezone text not null default 'Asia/Jakarta' check (char_length(timezone) between 1 and 64);

create table public.lesson_progress (
  user_id     uuid not null references auth.users (id) on delete cascade,
  lesson_slug text not null check (lesson_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(lesson_slug) <= 64),
  status      text not null check (status in ('in_progress', 'passed')),
  best_score  smallint check (best_score between 0 and 10),
  updated_at  timestamptz not null default now(),
  primary key (user_id, lesson_slug)
);

create table public.sign_marks (
  user_id       uuid not null references auth.users (id) on delete cascade,
  sign_slug     text not null check (sign_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(sign_slug) <= 64),
  understood_at timestamptz not null default now(),
  primary key (user_id, sign_slug)
);

create table public.quiz_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  lesson_slug text not null check (lesson_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(lesson_slug) <= 64),
  score       smallint not null,
  total       smallint not null check (total between 1 and 10),
  passed      boolean not null,
  created_at  timestamptz not null default now(),
  check (score between 0 and total)
);

create index quiz_attempts_user_created on public.quiz_attempts (user_id, created_at);

-- prompt_key and answer_value hold a sign slug, or the spelled word and what was typed (brief §17).
create table public.quiz_answers (
  id            uuid primary key default gen_random_uuid(),
  attempt_id    uuid not null references public.quiz_attempts (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  question_type text not null check (question_type in ('guess_meaning', 'pick_sign', 'fingerspell')),
  prompt_key    text not null check (char_length(prompt_key) between 1 and 64),
  answer_value  text not null check (char_length(answer_value) <= 64),
  is_correct    boolean not null,
  response_ms   integer not null check (response_ms >= 0)
);

create index quiz_answers_attempt on public.quiz_answers (attempt_id);
create index quiz_answers_user_prompt on public.quiz_answers (user_id, prompt_key);

create table public.review_items (
  user_id   uuid not null references auth.users (id) on delete cascade,
  sign_slug text not null check (sign_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(sign_slug) <= 64),
  stage     smallint not null check (stage between 0 and 2),
  due_on    date not null,
  done_at   timestamptz,
  primary key (user_id, sign_slug)
);

-- The active queue (brief §17 "Indeks").
create index review_items_user_due on public.review_items (user_id, due_on) where done_at is null;

-- Guest data merged at login, by the id the browser gave it, so the same data is never merged twice (brief §12).
create table public.guest_merges (
  user_id   uuid not null references auth.users (id) on delete cascade,
  merge_id  uuid not null,
  merged_at timestamptz not null default now(),
  primary key (user_id, merge_id)
);

do $$
declare
  t text;
begin
  foreach t in array array['lesson_progress', 'sign_marks', 'quiz_attempts', 'quiz_answers', 'review_items', 'guest_merges']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      t || '_read_own',
      t
    );
  end loop;
end;
$$;

grant select on table public.profiles to service_role;

-- Server functions. They run as the caller (security invoker) and only service_role may call them, so a user's token
-- can never reach them. Each takes the user id from the server, which reads it from verified claims.

-- Everything the pages need about one learner, in the shape of the browser's progress (brief "Ringkasan progress").
create function public.progress_snapshot(p_user_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'timezone', coalesce((select p.timezone from public.profiles p where p.user_id = p_user_id), 'Asia/Jakarta'),
    'lessons', coalesce((
      select jsonb_object_agg(l.lesson_slug, jsonb_strip_nulls(jsonb_build_object(
        'status', l.status, 'updatedAt', l.updated_at, 'bestScore', l.best_score)))
      from public.lesson_progress l where l.user_id = p_user_id), '{}'::jsonb),
    'signs', coalesce((
      select jsonb_object_agg(m.sign_slug, jsonb_build_object('understoodAt', m.understood_at))
      from public.sign_marks m where m.user_id = p_user_id), '{}'::jsonb),
    'reviews', coalesce((
      select jsonb_object_agg(r.sign_slug, jsonb_build_object('stage', r.stage, 'dueOn', r.due_on, 'doneAt', r.done_at))
      from public.review_items r where r.user_id = p_user_id), '{}'::jsonb),
    'signStats', coalesce((
      select jsonb_object_agg(s.prompt_key, jsonb_build_object('attempts', s.attempts, 'wrong', s.wrong))
      from (
        select a.prompt_key, count(*) as attempts, count(*) filter (where not a.is_correct) as wrong
        from public.quiz_answers a
        where a.user_id = p_user_id and a.question_type <> 'fingerspell'
        group by a.prompt_key
      ) s), '{}'::jsonb),
    'quizzes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'lessonSlug', q.lesson_slug, 'score', q.score, 'total', q.total, 'passed', q.passed, 'createdAt', q.created_at)
        order by q.created_at)
      from (
        select * from public.quiz_attempts a where a.user_id = p_user_id order by a.created_at desc limit 20
      ) q), '[]'::jsonb)
  );
$$;

-- A graded quiz (submitQuiz): the attempt and its answers, the lesson's status and best score, and the review queue.
-- A pass never drops back. Signs answered wrong go to stage 0, due on p_due_on (tomorrow in the learner's zone).
create function public.save_quiz_attempt(
  p_user_id uuid,
  p_lesson_slug text,
  p_score integer,
  p_total integer,
  p_passed boolean,
  p_answers jsonb,
  p_wrong_signs text[],
  p_due_on date
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_attempt uuid;
begin
  insert into public.quiz_attempts (user_id, lesson_slug, score, total, passed)
  values (p_user_id, p_lesson_slug, p_score, p_total, p_passed)
  returning id into v_attempt;

  insert into public.quiz_answers (attempt_id, user_id, question_type, prompt_key, answer_value, is_correct, response_ms)
  select v_attempt, p_user_id, a.question_type, a.prompt_key, a.answer_value, a.is_correct, a.response_ms
  from jsonb_to_recordset(p_answers)
    as a(question_type text, prompt_key text, answer_value text, is_correct boolean, response_ms integer);

  insert into public.lesson_progress as l (user_id, lesson_slug, status, best_score, updated_at)
  values (p_user_id, p_lesson_slug, case when p_passed then 'passed' else 'in_progress' end, p_score, now())
  on conflict (user_id, lesson_slug) do update set
    status = case when l.status = 'passed' or excluded.status = 'passed' then 'passed' else 'in_progress' end,
    best_score = greatest(coalesce(l.best_score, 0), excluded.best_score),
    updated_at = now();

  insert into public.review_items as r (user_id, sign_slug, stage, due_on, done_at)
  select distinct p_user_id, s, 0, p_due_on, null::timestamptz from unnest(p_wrong_signs) as s
  on conflict (user_id, sign_slug) do update set stage = 0, due_on = excluded.due_on, done_at = null;

  return v_attempt;
end;
$$;

-- Opening a lesson marks it in progress once; a stored status is never changed here.
create function public.open_lesson(p_user_id uuid, p_lesson_slug text)
returns void
language sql
set search_path = ''
as $$
  insert into public.lesson_progress (user_id, lesson_slug, status)
  values (p_user_id, p_lesson_slug, 'in_progress')
  on conflict (user_id, lesson_slug) do nothing;
$$;

-- The "Sudah paham" toggle (markSignUnderstood).
create function public.set_sign_mark(p_user_id uuid, p_sign_slug text, p_understood boolean)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_understood then
    insert into public.sign_marks (user_id, sign_slug) values (p_user_id, p_sign_slug)
    on conflict (user_id, sign_slug) do nothing;
  else
    delete from public.sign_marks where user_id = p_user_id and sign_slug = p_sign_slug;
  end if;
end;
$$;

-- One review answer (submitReview), with the new state worked out by the server from the schedule rules.
create function public.save_review_item(p_user_id uuid, p_sign_slug text, p_stage integer, p_due_on date, p_done_at timestamptz)
returns void
language sql
set search_path = ''
as $$
  insert into public.review_items (user_id, sign_slug, stage, due_on, done_at)
  values (p_user_id, p_sign_slug, p_stage, p_due_on, p_done_at)
  on conflict (user_id, sign_slug) do update set stage = excluded.stage, due_on = excluded.due_on, done_at = excluded.done_at;
$$;

-- Guest progress at login (mergeGuestProgress, brief §12): passes are united, the best score is the higher one, marks
-- keep the earlier time, and the queue keeps the lower stage and the nearer date. Returns false, changing nothing,
-- when this merge id was merged before.
create function public.merge_guest_progress(p_user_id uuid, p_merge_id uuid, p_lessons jsonb, p_marks jsonb, p_reviews jsonb)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  insert into public.guest_merges (user_id, merge_id) values (p_user_id, p_merge_id)
  on conflict (user_id, merge_id) do nothing;
  if not found then
    return false;
  end if;

  insert into public.lesson_progress as l (user_id, lesson_slug, status, best_score, updated_at)
  select p_user_id, g.lesson_slug, g.status, g.best_score, g.updated_at
  from jsonb_to_recordset(p_lessons) as g(lesson_slug text, status text, best_score smallint, updated_at timestamptz)
  on conflict (user_id, lesson_slug) do update set
    status = case when l.status = 'passed' or excluded.status = 'passed' then 'passed' else 'in_progress' end,
    best_score = case
      when l.best_score is null then excluded.best_score
      when excluded.best_score is null then l.best_score
      else greatest(l.best_score, excluded.best_score)
    end,
    updated_at = greatest(l.updated_at, excluded.updated_at);

  insert into public.sign_marks as m (user_id, sign_slug, understood_at)
  select p_user_id, g.sign_slug, g.understood_at
  from jsonb_to_recordset(p_marks) as g(sign_slug text, understood_at timestamptz)
  on conflict (user_id, sign_slug) do update set understood_at = least(m.understood_at, excluded.understood_at);

  -- A sign still waiting in either queue stays in the queue; two waiting entries take the lower stage and nearer date.
  insert into public.review_items as r (user_id, sign_slug, stage, due_on, done_at)
  select p_user_id, g.sign_slug, g.stage, g.due_on, g.done_at
  from jsonb_to_recordset(p_reviews) as g(sign_slug text, stage smallint, due_on date, done_at timestamptz)
  on conflict (user_id, sign_slug) do update set
    stage = case
      when r.done_at is not null and excluded.done_at is null then excluded.stage
      when r.done_at is null and excluded.done_at is not null then r.stage
      else least(r.stage, excluded.stage)
    end,
    due_on = case
      when r.done_at is not null and excluded.done_at is null then excluded.due_on
      when r.done_at is null and excluded.done_at is not null then r.due_on
      else least(r.due_on, excluded.due_on)
    end,
    done_at = case
      when r.done_at is null or excluded.done_at is null then null
      else least(r.done_at, excluded.done_at)
    end;

  return true;
end;
$$;

-- Every row of one account (exportMyData, brief §18 promise 4).
create function public.export_my_data(p_user_id uuid)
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
    'guest_merges', coalesce((select jsonb_agg(to_jsonb(t) order by t.merged_at) from public.guest_merges t where t.user_id = p_user_id), '[]'::jsonb)
  );
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'progress_snapshot(uuid)',
    'save_quiz_attempt(uuid, text, integer, integer, boolean, jsonb, text[], date)',
    'open_lesson(uuid, text)',
    'set_sign_mark(uuid, text, boolean)',
    'save_review_item(uuid, text, integer, date, timestamptz)',
    'merge_guest_progress(uuid, uuid, jsonb, jsonb, jsonb)',
    'export_my_data(uuid)'
  ]
  loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;

// @vitest-environment node
import type { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { addUser, as, migratedDatabase } from './supabase-db';

// Brief §17 "Uji aturan akses dan model" and F2-09: two accounts stay fully apart. These run the real migrations and
// switch to the API roles the way PostgREST does, so they check the grants and policies, not the app code.

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';

const PROGRESS_TABLES = ['lesson_progress', 'sign_marks', 'quiz_attempts', 'quiz_answers', 'review_items', 'guest_merges', 'sign_reports'] as const;
const USER_TABLES = ['profiles', ...PROGRESS_TABLES] as const;

const FUNCTION_CALLS: Record<string, string> = {
  progress_snapshot: `select public.progress_snapshot('${ALICE}')`,
  save_quiz_attempt: `select public.save_quiz_attempt('${ALICE}', 'l1', 10, 10, true, '[]'::jsonb, array[]::text[], '2026-12-14')`,
  open_lesson: `select public.open_lesson('${ALICE}', 'l2')`,
  set_sign_mark: `select public.set_sign_mark('${ALICE}', 'z', true)`,
  save_review_item: `select public.save_review_item('${ALICE}', 'z', 1, '2026-12-20', null)`,
  merge_guest_progress: `select public.merge_guest_progress('${ALICE}', gen_random_uuid(), '[]'::jsonb, '[]'::jsonb, '[]'::jsonb)`,
  export_my_data: `select public.export_my_data('${ALICE}')`,
  report_sign: `select public.report_sign('${ALICE}', 'a', 'other', '', 5, 20)`,
};

/** One row in every progress table for a user, written as the server writes it: through the functions, as service_role. */
async function seed(db: PGlite, userId: string): Promise<void> {
  const answers = JSON.stringify([
    { question_type: 'guess_meaning', prompt_key: 'a', answer_value: 'b', is_correct: false, response_ms: 800 },
  ]);
  await as(db, 'service_role', null, async () => {
    await db.query(`select public.save_quiz_attempt($1, 'l1', 7, 10, false, $2::jsonb, array['a'], '2026-12-14')`, [userId, answers]);
    await db.query(`select public.set_sign_mark($1, 'a', true)`, [userId]);
    await db.query(`select public.merge_guest_progress($1, gen_random_uuid(), '[]'::jsonb, '[]'::jsonb, '[]'::jsonb)`, [userId]);
    await db.query(`select public.report_sign($1, 'a', 'broken_video', 'video tidak jalan', 5, 20)`, [userId]);
  });
}

async function owners(db: PGlite, table: string): Promise<string[]> {
  const { rows } = await db.query<{ owner: string }>(`select distinct user_id::text as owner from public.${table} order by 1`);
  return rows.map((row) => row.owner);
}

let db: PGlite;

beforeEach(async () => {
  db = await migratedDatabase();
  await addUser(db, ALICE, 'Alice');
  await addUser(db, BOB, 'Bob');
  await seed(db, ALICE);
  await seed(db, BOB);
});

describe('row access between accounts', () => {
  it('starts with rows for both accounts in every table', async () => {
    for (const table of USER_TABLES) expect(await owners(db, table), table).toEqual([ALICE, BOB]);
  });

  it.each(USER_TABLES)('lets a signed-in user read only their own rows in %s', async (table) => {
    expect(await as(db, 'authenticated', ALICE, () => owners(db, table))).toEqual([ALICE]);
    expect(await as(db, 'authenticated', BOB, () => owners(db, table))).toEqual([BOB]);
  });

  it.each(USER_TABLES)('shows nothing in %s to a token without a user', async (table) => {
    expect(await as(db, 'authenticated', null, () => owners(db, table))).toEqual([]);
  });

  it.each(USER_TABLES)('refuses anon any read of %s', async (table) => {
    await expect(as(db, 'anon', null, () => owners(db, table))).rejects.toThrow(/permission denied/);
  });
});

describe('writes with a user token', () => {
  it('refuses a signed-in user writing a quiz attempt directly', async () => {
    await expect(
      as(db, 'authenticated', ALICE, () =>
        db.query(`insert into public.quiz_attempts (user_id, lesson_slug, score, total, passed) values ($1, 'l1', 10, 10, true)`, [ALICE]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it.each(PROGRESS_TABLES)('refuses a signed-in user updating or deleting rows in %s', async (table) => {
    await expect(as(db, 'authenticated', ALICE, () => db.query(`update public.${table} set user_id = user_id`))).rejects.toThrow(/permission denied/);
    await expect(as(db, 'authenticated', ALICE, () => db.query(`delete from public.${table}`))).rejects.toThrow(/permission denied/);
  });

  it('refuses a signed-in user changing their profile directly', async () => {
    await expect(
      as(db, 'authenticated', ALICE, () => db.query(`update public.profiles set timezone = 'UTC' where user_id = $1`, [ALICE])),
    ).rejects.toThrow(/permission denied/);
  });

  it('leaves every row as it was after the refused writes', async () => {
    const { rows } = await db.query<{ score: number }>(`select score from public.quiz_attempts where user_id = $1`, [ALICE]);
    expect(rows).toEqual([{ score: 7 }]);
  });
});

describe('server functions', () => {
  it.each(Object.keys(FUNCTION_CALLS))('refuses %s to signed-in users and anon', async (name) => {
    const call = FUNCTION_CALLS[name]!;
    await expect(as(db, 'authenticated', ALICE, () => db.query(call))).rejects.toThrow(/permission denied/);
    await expect(as(db, 'anon', null, () => db.query(call))).rejects.toThrow(/permission denied/);
  });

  it('refuses the new-user trigger function to signed-in users and anon', async () => {
    await expect(as(db, 'authenticated', ALICE, () => db.query('select public.handle_new_user()'))).rejects.toThrow();
    await expect(as(db, 'anon', null, () => db.query('select public.handle_new_user()'))).rejects.toThrow();
  });
});

describe('deleting an account', () => {
  it('removes every row of that account and keeps the other account whole', async () => {
    await db.query('delete from auth.users where id = $1', [ALICE]);
    for (const table of USER_TABLES) expect(await owners(db, table), table).toEqual([BOB]);
  });
});

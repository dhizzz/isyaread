// @vitest-environment node
import type { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { reportSign } from '@/features/report/service';
import { supabaseReportStore } from '@/features/report/store';
import { pgliteClient } from './rpc-client';
import { addUser, as, migratedDatabase } from './supabase-db';

// F3-04 "Tersimpan dan dibatasi": the real migration and the real store, with report_sign run as service_role.

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';

let db: PGlite;

function deps(userId: string | null) {
  return { store: supabaseReportStore(pgliteClient(db)), isSign: (slug: string) => ['a', 'b'].includes(slug), userId };
}

async function count(where = 'true'): Promise<number> {
  const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from public.sign_reports where ${where}`);
  return rows[0]!.n;
}

beforeEach(async () => {
  db = await migratedDatabase();
  await addUser(db, ALICE, 'Alice');
  await addUser(db, BOB, 'Bob');
});

describe('reportSign against the database', () => {
  it('saves a report with the account from the server, never from the input', async () => {
    const result = await reportSign(deps(ALICE), { signSlug: 'a', reason: 'wrong_shape', note: ' jari kurang rapat ', userId: BOB });
    expect(result).toEqual({ ok: true });
    const { rows } = await db.query('select user_id, sign_slug, reason, note from public.sign_reports');
    expect(rows).toEqual([{ user_id: ALICE, sign_slug: 'a', reason: 'wrong_shape', note: 'jari kurang rapat' }]);
  });

  it('saves a guest report without a user id', async () => {
    expect(await reportSign(deps(null), { signSlug: 'b', reason: 'other' })).toEqual({ ok: true });
    expect(await count('user_id is null')).toBe(1);
  });

  it('stops an account after 5 reports in an hour, without touching other accounts', async () => {
    for (let i = 0; i < 5; i++) expect(await reportSign(deps(ALICE), { signSlug: 'a', reason: 'other' })).toEqual({ ok: true });
    expect(await reportSign(deps(ALICE), { signSlug: 'a', reason: 'other' })).toEqual({ ok: false, error: 'rate_limited' });
    expect(await reportSign(deps(BOB), { signSlug: 'a', reason: 'other' })).toEqual({ ok: true });
    expect(await count(`user_id = '${ALICE}'`)).toBe(5);
  });

  it('lets an account report again once its reports are older than an hour', async () => {
    for (let i = 0; i < 5; i++) await reportSign(deps(ALICE), { signSlug: 'a', reason: 'other' });
    await db.query(`update public.sign_reports set created_at = now() - interval '61 minutes'`);
    expect(await reportSign(deps(ALICE), { signSlug: 'a', reason: 'other' })).toEqual({ ok: true });
  });

  it('shares one hourly limit among all guests (Q11)', async () => {
    for (let i = 0; i < 20; i++) expect(await reportSign(deps(null), { signSlug: 'a', reason: 'other' })).toEqual({ ok: true });
    expect(await reportSign(deps(null), { signSlug: 'b', reason: 'other' })).toEqual({ ok: false, error: 'rate_limited' });
    expect(await reportSign(deps(ALICE), { signSlug: 'a', reason: 'other' })).toEqual({ ok: true });
  });

  it('removes reports older than 12 months when a new one is saved', async () => {
    await reportSign(deps(BOB), { signSlug: 'a', reason: 'other' });
    await db.query(`update public.sign_reports set created_at = now() - interval '13 months'`);
    await reportSign(deps(ALICE), { signSlug: 'b', reason: 'other' });
    expect(await count()).toBe(1);
    expect(await count(`user_id = '${ALICE}'`)).toBe(1);
  });

  it('refuses a note over 500 characters in the table itself', async () => {
    await expect(
      as(db, 'service_role', null, () => db.query(`select public.report_sign(null, 'a', 'other', repeat('x', 501), 5, 20)`)),
    ).rejects.toThrow(/check constraint/);
  });

  it('includes the account reports in the data export', async () => {
    await reportSign(deps(ALICE), { signSlug: 'a', reason: 'broken_video', note: 'mati' });
    await reportSign(deps(BOB), { signSlug: 'b', reason: 'other' });
    const { rows } = await as(db, 'service_role', null, () =>
      db.query<{ data: { sign_reports: { sign_slug: string }[] } }>(`select public.export_my_data($1) as data`, [ALICE]),
    );
    expect(rows[0]!.data.sign_reports.map((report) => report.sign_slug)).toEqual(['a']);
  });

  it('refuses anyone but the server writing a report directly', async () => {
    const insert = `insert into public.sign_reports (sign_slug, reason) values ('a', 'other')`;
    await expect(as(db, 'anon', null, () => db.query(insert))).rejects.toThrow(/permission denied/);
    await expect(as(db, 'authenticated', ALICE, () => db.query(insert))).rejects.toThrow(/permission denied/);
  });

  it('keeps guest reports out of every signed-in reader', async () => {
    await reportSign(deps(null), { signSlug: 'a', reason: 'other' });
    const { rows } = await as(db, 'authenticated', ALICE, () => db.query('select * from public.sign_reports'));
    expect(rows).toEqual([]);
  });
});

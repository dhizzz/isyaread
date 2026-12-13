import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = new URL('../../../../supabase/migrations/', import.meta.url);

/**
 * What a Supabase project has before our migrations run, reduced to what they use: the three API roles (service_role
 * bypasses RLS, as on Supabase), auth.users, and auth.uid() reading the JWT subject the way PostgREST sets it.
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb not null default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;
`;

export type Role = 'anon' | 'authenticated' | 'service_role';

/** A fresh database with every migration in supabase/migrations applied in order, as `supabase db push` would. */
export async function migratedDatabase(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const files = readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort();
  for (const file of files) await db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'));
  return db;
}

/** Runs queries as an API role, with the user id PostgREST would take from the token, then switches back. */
export async function as<T>(db: PGlite, role: Role, userId: string | null, run: () => Promise<T>): Promise<T> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
  await db.exec(`set role ${role}`);
  try {
    return await run();
  } finally {
    await db.exec('reset role');
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}

export async function addUser(db: PGlite, id: string, name: string): Promise<void> {
  await db.query(`insert into auth.users (id, raw_user_meta_data) values ($1, jsonb_build_object('full_name', $2::text))`, [id, name]);
}

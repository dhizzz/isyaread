import type { PGlite } from '@electric-sql/pglite';
import type { SupabaseClient } from '@supabase/supabase-js';
import { as } from './supabase-db';

/** Arguments that are JSON or text arrays in migration create_progress; every other argument Postgres types itself. */
const JSON_ARGS = new Set(['p_answers', 'p_lessons', 'p_marks', 'p_reviews']);
const TEXT_ARRAY_ARGS = new Set(['p_wrong_signs']);

/**
 * The part of a secret-key Supabase client that store.ts uses, backed by PGlite: rpc runs the function as
 * service_role, the way PostgREST does, and auth.admin.deleteUser deletes the auth user. So the tests run the real
 * store mapping against the real migration.
 */
export function pgliteClient(db: PGlite): SupabaseClient {
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const entries = Object.entries(args);
    const params = entries.map(([key, value]) => (JSON_ARGS.has(key) || TEXT_ARRAY_ARGS.has(key) ? JSON.stringify(value) : value));
    const named = entries.map(([key], index) => {
      const slot = `$${index + 1}`;
      if (JSON_ARGS.has(key)) return `${key} => ${slot}::jsonb`;
      if (TEXT_ARRAY_ARGS.has(key)) return `${key} => array(select jsonb_array_elements_text(${slot}::jsonb))`;
      return `${key} => ${slot}`;
    });
    try {
      const { rows } = await as(db, 'service_role', null, () =>
        db.query<{ result: unknown }>(`select public.${name}(${named.join(', ')}) as result`, params),
      );
      return { data: rows[0]?.result ?? null, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : String(error) } };
    }
  };
  const deleteUser = async (id: string) => {
    await db.query('delete from auth.users where id = $1', [id]);
    return { data: {}, error: null };
  };
  return { rpc, auth: { admin: { deleteUser } } } as unknown as SupabaseClient;
}

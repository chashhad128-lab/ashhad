import { getSupabaseAdminClient } from "./admin";

/**
 * Inserts a row with the service-role client.
 * Never throws: form submissions should still work if the DB is unavailable.
 */
export async function saveRecord(table: string, row: Record<string, unknown>) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return { ok: true as const, skipped: true as const };

  const { error } = await supabase.from(table).insert(row);
  if (error) {
    console.error(`[supabase] Could not save to ${table}:`, error.message);
    return { ok: false as const, error: error.message };
  }
  return { ok: true as const };
}

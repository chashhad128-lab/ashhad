import { createClient } from "@supabase/supabase-js";
import { isSupabaseAdminConfigured, supabaseServiceKey, supabaseUrl } from "./env";

/**
 * Service-role client for server-only writes (form submissions, admin actions).
 * Never import this into a Client Component.
 */
export function getSupabaseAdminClient() {
  if (!isSupabaseAdminConfigured) return null;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

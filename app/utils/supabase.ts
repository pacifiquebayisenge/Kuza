import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null | undefined

/**
 * De Supabase-client, of null als Kuza (nog) niet gekoppeld is.
 * Zonder koppeling werkt de app volledig lokaal.
 */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client
  const { supabaseUrl, supabaseKey } = useRuntimeConfig().public as { supabaseUrl?: string, supabaseKey?: string }
  client = supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          // De link uit een bevestigings- of herstelmail logt je meteen in.
          detectSessionInUrl: true,
          flowType: 'pkce',
          storageKey: 'kuza:auth',
        },
      })
    : null
  return client
}

import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'

let supabaseClient: ReturnType<typeof createClient<Database>> | null = null

/**
 * Create the browser Supabase client only when configuration is available.
 * VITE_ values are public and must never contain service-role or secret keys.
 */
export function getSupabaseClient() {
  if (supabaseClient) return supabaseClient

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di .env.local.',
    )
  }

  supabaseClient = createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })

  return supabaseClient
}

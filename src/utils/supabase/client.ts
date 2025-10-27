// src/utils/supabase/client.ts
import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser Supabase client used by components for realtime.
 * Uses public/anon key (NEXT_PUBLIC_SUPABASE_ANON_KEY).
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    // prefer ANON key name to avoid confusion
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,

    // extra options to improve websocket reliability behind proxies
    {
      realtime: {
        // reduce events-per-second if needed; optional
        params: { eventsPerSecond: "10" },
      },
      global: {
        headers: {
          // helpful on some hosted setups to ensure https forwarded
          "x-forwarded-proto": "https",
        },
      },
    }
  );
}

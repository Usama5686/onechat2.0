// src/utils/supabase/browserSingleton.ts

import { createBrowserClient } from "@supabase/ssr";

let browserClient: any = null;

export function getBrowserClient() {
  if (!browserClient) {
    browserClient = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return browserClient;
}

import "server-only";

import { createClient } from "@supabase/supabase-js";
import { limitedBetaEnabled } from "@/lib/limited-beta";

export function createServiceClient() {
  if (limitedBetaEnabled()) throw new Error("Privileged invitation operations are disabled in the limited beta");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for invitation verification");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

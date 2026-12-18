import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { navigationLoginPath } from "@/lib/auth-continuation";

// Page-entry UX only. Existing page readers, RPCs and RLS remain authoritative.
export async function requireNavigationSession(destination: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(navigationLoginPath(destination));
  return { supabase, user };
}

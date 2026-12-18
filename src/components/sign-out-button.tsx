"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { lockForSignOut, recoverFailedSignOut, finishSignOut } from "@/lib/session-privacy";

export default function SignOutButton() {
  const supabase = createClient();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSignOut() {
    if (pending) return;
    setPending(true); setMessage("");
    lockForSignOut();
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      finishSignOut();
    } catch { setMessage("We could not confirm sign-out. Please try again."); recoverFailedSignOut(); }
    finally { setPending(false); }
  }

  return (
    <><button
      onClick={handleSignOut}
      disabled={pending}
      className="min-h-11 whitespace-nowrap rounded-lg border border-control px-4 py-2 text-sm font-medium text-secondary transition hover:bg-subtle"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>{message && <p role="alert" className="max-w-xs text-sm text-warning">{message}</p>}</>
  );
}

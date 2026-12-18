"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isPrivatePage } from "@/lib/private-page";
import { installSessionPrivacy, type PrivacyStatus } from "@/lib/session-privacy";

export default function SessionPrivacyBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const privatePage = isPrivatePage(pathname);
  const root = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof installSessionPrivacy> | null>(null);
  const [status, setStatus] = useState<PrivacyStatus>("checking");

  useLayoutEffect(() => {
    // Public login/recovery pages keep their existing SDK lifecycle.
    if (!privatePage || !root.current) return;
    const privacy = installSessionPrivacy(root.current, createClient().auth, setStatus);
    controller.current = privacy;
    return () => { privacy.dispose(); controller.current = null; };
  }, [privatePage]);
  useLayoutEffect(() => { controller.current?.navigate(pathname); }, [pathname]);

  return <>
    {privatePage && status !== "ready" && <p role="status" className="fixed inset-0 z-50 grid place-items-center bg-slate-950 p-6 text-center text-slate-200">{status === "leaving" ? "Signing out…" : status === "blocked" ? "Returning to sign in…" : "Checking your session…"}</p>}
    <div ref={root} style={privatePage ? { visibility: "hidden" } : undefined} inert={privatePage} aria-hidden={privatePage ? true : undefined}>
      {status === "blocked" ? null : children}
    </div>
    <noscript><p>JavaScript is needed to securely view your TILT workspace.</p></noscript>
  </>;
}

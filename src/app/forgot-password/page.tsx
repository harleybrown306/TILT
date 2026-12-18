"use client";
import { BrandLogo } from "@/components/brand-logo";

import { FormEvent, useState } from "react";
import { authPath } from "@/lib/auth-continuation";
import { canonicalAuthCallbackUrl, createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const redirectTo = canonicalAuthCallbackUrl("/reset-password");
    if (!redirectTo) {
      setError("Password reset is temporarily unavailable. Please contact support.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    setLoading(false);
    if (error) { setError("We could not request a password reset. Please try again later."); return; }
    setSent(true);
  }
  return <main className="flex min-h-screen items-center justify-center bg-background px-6"><div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-xl"><BrandLogo /><h1 className="mt-2 text-3xl font-bold text-foreground">Reset your password</h1>{sent ? <p className="mt-5 text-sm text-secondary">If an account exists for that email, we&apos;ve sent password reset instructions.</p> : <form onSubmit={submit} className="mt-6 space-y-5"><label className="block text-sm font-medium text-secondary">Email<input className="mt-2 w-full rounded-lg border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<button disabled={loading} className="w-full rounded-lg bg-action px-4 py-3 font-semibold text-on-action disabled:opacity-60">{loading ? "Sending..." : "Send reset instructions"}</button></form>}<p className="mt-6 text-sm text-muted"><a className="text-emphasis hover:text-emphasis" href={authPath("/login", null)}>Back to sign in</a></p></div></main>;
}

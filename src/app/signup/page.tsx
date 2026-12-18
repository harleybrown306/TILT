"use client";
import { BrandLogo } from "@/components/brand-logo";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authPath, safeAuthContinuation } from "@/lib/auth-continuation";
import { canonicalAuthCallbackUrl, createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  return <Suspense fallback={<main className="min-h-screen bg-background" />}><SignupForm /></Suspense>;
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [confirmationNeeded, setConfirmationNeeded] = useState(false);
  const [loading, setLoading] = useState(false);
  const next = searchParams.get("next");

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const destination = safeAuthContinuation(next);
    const emailRedirectTo = canonicalAuthCallbackUrl(destination);
    if (!emailRedirectTo) {
      setError("Account signup is temporarily unavailable. Please contact support.");
      setLoading(false);
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo,
      },
    });
    if (error) {
      setError("We could not create your account. Check your details and try again.");
      setLoading(false);
      return;
    }
    if (!data.session) {
      setConfirmationNeeded(true);
      setLoading(false);
      return;
    }
    router.push(destination);
    router.refresh();
  }

  return <main className="flex min-h-screen items-center justify-center bg-background px-6"><div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-xl">
    <BrandLogo />
    <h1 className="mt-2 text-3xl font-bold text-foreground">Create your account</h1>
    {confirmationNeeded ? <div className="mt-5 space-y-4 text-sm text-secondary"><p>Check your email to confirm your account.</p><p>After confirming, you can continue to TILT from the email link.</p><a className="text-emphasis hover:text-emphasis" href={authPath("/login", next)}>Back to sign in</a></div> : <>
      <p className="mt-2 text-sm text-muted">Your team access is determined by your team memberships.</p>
      <form onSubmit={handleSignup} className="mt-6 space-y-5">
        <label className="block text-sm font-medium text-secondary">Full name<input className="mt-2 w-full rounded-lg border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong" value={fullName} onChange={(event) => setFullName(event.target.value)} required autoComplete="name" /></label>
        <label className="block text-sm font-medium text-secondary">Email<input className="mt-2 w-full rounded-lg border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
        <label className="block text-sm font-medium text-secondary">Password<input className="mt-2 w-full rounded-lg border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="new-password" /></label>
        {error && <p role="alert" className="rounded-lg border border-danger bg-danger-surface p-3 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-action px-4 py-3 font-semibold text-on-action disabled:opacity-60">{loading ? "Creating account..." : "Create account"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">Already have an account? <a className="font-medium text-emphasis hover:text-emphasis" href={authPath("/login", next)}>Sign in</a></p>
    </>}
  </div></main>;
}

"use client";
import { BrandLogo } from "@/components/brand-logo";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { resetPassword } from "./actions";
import { initialResetPasswordState } from "./reset-password-state";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(resetPassword, initialResetPasswordState);
  return <main className="flex min-h-screen items-center justify-center bg-background px-6"><div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-xl"><BrandLogo /><h1 className="mt-2 text-3xl font-bold text-foreground">Choose a new password</h1>{state.status === "success" ? <div className="mt-5 space-y-4"><p className="text-sm text-secondary">{state.message}</p><button onClick={() => { router.push("/"); router.refresh(); }} className="rounded-lg bg-action px-4 py-3 font-semibold text-on-action">Continue to TILT</button></div> : <form action={action} className="mt-6 space-y-5"><label className="block text-sm font-medium text-secondary">New password<input className="mt-2 w-full rounded-lg border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong" name="password" type="password" required autoComplete="new-password" /></label><label className="block text-sm font-medium text-secondary">Confirm password<input className="mt-2 w-full rounded-lg border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong" name="confirmation" type="password" required autoComplete="new-password" /></label>{state.status === "error" && <p role="alert" className="text-sm text-danger">{state.message}</p>}<button disabled={pending} className="w-full rounded-lg bg-action px-4 py-3 font-semibold text-on-action disabled:opacity-60">{pending ? "Updating..." : "Update password"}</button></form>}</div></main>;
}

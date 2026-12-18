import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";

export default function ResetPasswordSuccessPage() {
  return <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground"><div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-xl"><BrandLogo /><h1 className="mt-2 text-3xl font-bold">Password updated successfully</h1><p className="mt-3 text-sm text-muted">Your password has been changed.</p><Link href="/" className="mt-6 inline-block rounded-lg bg-action px-4 py-3 font-semibold text-on-action transition hover:bg-action-hover">Continue to TILT</Link></div></main>;
}

import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
export default function NotFound() {
  return <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground"><section className="w-full max-w-md rounded-2xl border border-line bg-surface p-8"><BrandLogo /><h1 className="mt-3 text-2xl font-bold">Page unavailable</h1><p className="mt-3 text-secondary">This link may be outdated, or this page may not be available to your account.</p><div className="mt-6 flex flex-wrap gap-4"><Link href="/" className="rounded-lg bg-action px-4 py-3 font-semibold text-on-action">Your dashboard</Link><Link href="/login" className="rounded-lg border border-control px-4 py-3">Sign in</Link></div></section></main>;
}

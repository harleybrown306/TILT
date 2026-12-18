"use client";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";

type ErrorRecoveryProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function ErrorRecovery({ error, retry }: ErrorRecoveryProps) {
  // Next.js supplies an opaque digest for server errors. Never render the
  // error message: it can contain sensitive server-side detail in development.
  const reference = typeof error.digest === "string" && error.digest ? error.digest : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-xl">
        <BrandLogo />
        <h1 className="mt-3 text-2xl font-bold">Something went wrong</h1>
        <p className="mt-3 text-sm text-secondary">Your information was not shown. You can try again safely.</p>
        {reference && <p className="mt-4 text-xs text-muted">Support reference: {reference}</p>}
        <button type="button" onClick={retry} className="mt-6 rounded-lg bg-action px-4 py-3 font-semibold text-on-action transition hover:bg-action-hover">
          Try again
        </button>
        <nav aria-label="Page recovery" className="mt-5 flex flex-wrap justify-center gap-4"><Link href="/" className="inline-flex min-h-11 items-center text-emphasis">Your dashboard</Link><Link href="/login" className="inline-flex min-h-11 items-center text-secondary underline">Sign in</Link></nav>
      </section>
    </main>
  );
}

import { BrandMasthead } from "@/components/brand-logo";
export default function LoadingTeamAnalytics() {
  return <main className="min-h-screen bg-background px-6 py-10 text-foreground" aria-busy="true">
    <div className="mx-auto max-w-6xl"><BrandMasthead />
      <section className="rounded-2xl border border-line bg-surface p-6" aria-live="polite">
        <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Team Analytics</p>
        <h1 className="mt-2 text-3xl font-bold">Loading team analytics…</h1>
        <p className="mt-3 text-sm text-muted">Preparing your team&apos;s completed training and attendance summary.</p>
        <div aria-hidden="true" className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="h-28 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-28 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-28 animate-pulse rounded-2xl bg-subtle" />
        </div>
      </section>
    </div>
  </main>;
}

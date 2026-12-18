import DashboardWindows from "@/components/dashboard/dashboard-windows";
import { dashboardRange } from "@/lib/dashboard-window-metrics";
import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { deriveCoachAttentionSignals } from "@/lib/coach-attention-signals";
import { loadTeamAttentionAttendance } from "@/lib/team-attendance-server";
import { limitedBetaEnabled } from "@/lib/limited-beta";
import { requireNavigationSession } from "@/lib/navigation-session-server";

export type TeamDashboardProps = { navigationPath?: string; selectedTeam?: string; params: Promise<{ teamId: string }>; searchParams: Promise<{ range?: string }> };

export default async function TeamDashboardPage({ params, searchParams, navigationPath, selectedTeam }: TeamDashboardProps) {
  const { teamId } = await params;
  await requireNavigationSession(`/teams/${teamId}`);
  const limitedBeta = limitedBetaEnabled();
  const { team, sessions, athletes, asOfDate } = await loadTeamAttentionAttendance(teamId);
  const today = asOfDate;
  const signals = deriveCoachAttentionSignals({ sessions, today });
  const currentAthleteIds = new Set(athletes.map((athlete) => athlete.id));
  const range = dashboardRange((await searchParams)?.range, false);

  return <main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-6xl"><BrandMasthead />
    <Link href="/" className="text-sm font-medium text-emphasis hover:text-emphasis">← Back to dashboard</Link>
    <header className="mt-8 mb-10"><p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Coach Dashboard</p><h1 className="mt-2 text-4xl font-bold">{team.name}</h1><p className="mt-3 text-muted">Manage your roster, assignments, and athlete progress.</p></header>

    <section className="dashboard-window mb-8" aria-labelledby="attention-heading">
      <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Team signals</p>
      <h2 id="attention-heading" className="mt-1 text-2xl font-semibold">Needs Attention</h2>
      <p className="mt-1 text-sm text-muted">Signals use the last 7 closed days, independently of the overview filter.</p>
      {signals.length === 0 ? <p className="mt-4 rounded-2xl border border-line bg-surface p-5 text-muted">{limitedBeta ? "No training signals to show. Review an athlete’s history, or open Training to assign a plan." : "No eligible attention signals in the current closed-window data."}</p> : <ul className="mt-4 space-y-3">{signals.map((signal) => {
        const scheduleHref = `/teams/${teamId}/schedule?athlete=${encodeURIComponent(signal.athleteId)}`;
        const hasCurrentAthleteDetail = currentAthleteIds.has(signal.athleteId);
        return <li key={signal.id} className="rounded-2xl border border-line bg-surface p-5"><h3 className="text-lg font-semibold">{signal.athleteName}</h3><p className="mt-2 text-sm text-secondary">{signal.text}</p><div className="mt-4 flex flex-wrap gap-4 text-sm font-medium"><Link href={scheduleHref} className="text-emphasis hover:text-emphasis">View schedule for {signal.athleteName}</Link>{hasCurrentAthleteDetail ? <Link href={`/teams/${teamId}/athletes/${signal.athleteId}`} className="text-emphasis hover:text-emphasis">View {signal.athleteName}</Link> : null}</div></li>;
      })}</ul>}
    </section>

    <DashboardWindows records={sessions.map(session => ({ id: session.id, scheduledDate: session.scheduledDate, cancelled: session.storedStatus === "cancelled", completed: Boolean(session.hasCanonicalCompletion), prescribedWorkMs: session.prescribedWorkMs, athleteId: session.athleteId, athleteName: session.athleteName, exerciseAdherenceInput: session.exerciseAdherenceInput }))} today={today} range={range} path={`/teams/${teamId}`} rangePath={navigationPath} contextTeam={selectedTeam} staff athletes={athletes} />

  </div></main>;
}

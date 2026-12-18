import Link from "next/link";
import {
  coachSetupSteps,
  directorSetupAction,
  type CoachSetupTeam,
} from "@/lib/coach-setup";

type Props = {
  canCreateTeam: boolean;
  limitedBeta?: boolean;
  teams: CoachSetupTeam[];
};

const stateLabel = {
  complete: "Complete",
  next: "Next",
  waiting: "Later",
  review: "Review",
} as const;

const stateClass = {
  complete: "bg-subtle text-emphasis",
  next: "bg-subtle text-secondary",
  waiting: "bg-subtle text-secondary",
  review: "bg-warning-surface text-warning",
} as const;

export default function CoachSetupGuidance({ canCreateTeam, limitedBeta = false, teams }: Props) {
  const directorAction = directorSetupAction(canCreateTeam && !limitedBeta);

  if (!directorAction && teams.length === 0) return null;

  return (
    <section className="mb-10 rounded-2xl border border-strong bg-surface p-6 sm:p-8" aria-labelledby="coach-setup-heading">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">First assignment</p>
          <h2 id="coach-setup-heading" className="mt-2 text-2xl font-semibold">Set up your coaching workspace</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Use the steps below to move from a team and roster to a first assignment. TILT keeps plans in your coach library, so an active plan can be reused across teams where you coach.</p>
        </div>
        {directorAction && <Link href={directorAction.href} className="shrink-0 rounded-xl bg-action px-5 py-3 text-center font-semibold text-on-action transition hover:bg-action-hover">{teams.length ? "Create another team" : directorAction.label}</Link>}
      </div>

      {teams.length === 0 ? (
        <div className="mt-6 rounded-xl border border-control bg-background p-5">
          <h3 className="font-semibold">Start with a team</h3>
          <p className="mt-2 text-sm leading-6 text-muted">In this closed beta, a team is the workspace for your program’s roster, coaching staff, plans, assignments, and signals.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {teams.map((team) => {
            const steps = coachSetupSteps(team, limitedBeta);
            return <section key={team.teamId} aria-labelledby={`setup-team-${team.teamId}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id={`setup-team-${team.teamId}`} className="text-xl font-semibold">{team.teamName}</h3>
                <p className="text-sm capitalize text-muted">{team.role.replace("_", " ")}</p>
              </div>
              <ol className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {steps.map((step, index) => <li key={step.id} className="flex min-w-0 flex-col rounded-xl border border-control bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-secondary">{index + 1}. {step.title}</p>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${stateClass[step.state]}`}>{stateLabel[step.state]}</span>
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-6 text-muted">{step.description}</p>
                  {step.action ? <Link href={step.action.href} className="mt-5 inline-flex min-h-11 items-center font-semibold text-emphasis hover:text-emphasis">{step.action.label} <span aria-hidden="true" className="ml-1">→</span></Link> : <p className="mt-5 text-sm font-medium text-muted">Complete an earlier step first.</p>}
                </li>)}
              </ol>
            </section>;
          })}
        </div>
      )}
    </section>
  );
}

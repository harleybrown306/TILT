import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { loadTrainingResumeForAthlete } from "@/lib/training-resume-server";
import { loadMyFamilyAthleteContexts, resolveActiveAthleteContext } from "@/lib/my-athlete-contexts-server";
import { requireNavigationSession } from "@/lib/navigation-session-server";

function formatDuration(milliseconds: number) {
  const minutes = Math.round(milliseconds / 60_000);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${minutes}m`;
  return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}

function formatMonth(period: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "long",
    year: "numeric",
  }).format(new Date(`${period}-01T12:00:00Z`));
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      {detail && <p className="mt-2 text-xs text-muted">{detail}</p>}
    </div>
  );
}

export default async function TrainingResumePage({ searchParams }: { searchParams: Promise<{ athlete?: string }> }) {
  const requestedAthleteId = (await searchParams).athlete;
  await requireNavigationSession(requestedAthleteId ? `/training-resume?athlete=${encodeURIComponent(requestedAthleteId)}` : "/training-resume");
  const resolution = resolveActiveAthleteContext(await loadMyFamilyAthleteContexts(), requestedAthleteId);
  if (resolution.status === "unauthorized_request" || resolution.status === "ambiguous_context") return <main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-6xl"><h1 className="text-2xl font-semibold">Training profile unavailable</h1><p className="mt-2 text-muted">This training profile cannot be used with this account context.</p><Link href="/" className="mt-4 inline-block text-emphasis">Return to dashboard</Link></div></main>;
  if (resolution.status === "none") return <main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-6xl"><h1 className="text-2xl font-semibold">No training profile available</h1><Link href="/" className="mt-4 inline-block text-emphasis">Return to dashboard</Link></div></main>;
  const activeAthleteId = resolution.context.athleteId;
  const resume = await loadTrainingResumeForAthlete(activeAthleteId);
  const { overview, prescribedTrainingTime, streaks, exerciseAdherence, history } = resume;

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl">
        <Link href={`/?athlete=${encodeURIComponent(activeAthleteId)}`} className="text-sm font-medium text-emphasis hover:text-emphasis">
          ← Back to dashboard
        </Link>

        <header className="mt-8 mb-10">
          <BrandLogo />
          <h1 className="mt-2 text-4xl font-bold">Training Resume</h1>
          <p className="mt-3 max-w-3xl text-muted">
            Your Training Resume summarizes workouts recorded in TILT. Prescribed training time reflects documented workout prescriptions and does not verify physical effort or activity.
          </p>
        </header>

        {overview.completedWorkouts === 0 ? (
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-2xl font-semibold">Your training record will appear here.</h2>
            <p className="mt-2 text-muted">Complete an assigned workout to begin building your Training Resume.</p>
          </section>
        ) : (
          <>
            <section className="mb-10">
              <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Training Overview</p>
              <h2 className="mt-1 text-2xl font-semibold">Your documented training record</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <Metric label="Completed Workouts" value={overview.completedWorkouts} />
                <Metric label="Training Days" value={overview.trainingDays} />
                <Metric label="Training Since" value={overview.firstTrainingDate ? formatDate(overview.firstTrainingDate) : "N/A"} detail={overview.latestTrainingDate ? `Through ${formatDate(overview.latestTrainingDate)}` : undefined} />
                <Metric label="Current Streak" value={`${streaks.current} days`} detail="Consecutive training days" />
                <Metric label="Longest Streak" value={`${streaks.longest} days`} detail="Consecutive training days" />
              </div>
            </section>

            <section className="mb-10 rounded-2xl border border-line bg-surface p-6">
              <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Documented Prescribed Training Time</p>
              <p className="mt-2 text-4xl font-bold">{formatDuration(prescribedTrainingTime.prescribedWorkMs)}</p>
              <p className="mt-3 text-sm text-muted">
                {prescribedTrainingTime.coveredWorkoutCount === prescribedTrainingTime.totalCompletedWorkoutCount
                  ? `Documented for all ${prescribedTrainingTime.totalCompletedWorkoutCount} completed workouts.`
                  : `Documented for ${prescribedTrainingTime.coveredWorkoutCount} of ${prescribedTrainingTime.totalCompletedWorkoutCount} completed workouts.`}
              </p>
            </section>

            <section className="mb-10 rounded-2xl border border-line bg-surface p-6">
              <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Exercise Adherence</p>
              {exerciseAdherence.available ? (
                <>
                  <p className="mt-2 text-4xl font-bold">{Math.round(exerciseAdherence.percentage)}%</p>
                  <p className="mt-3 text-sm text-muted">{exerciseAdherence.completedBlocks} of {exerciseAdherence.prescribedBlocks} prescribed work blocks completed</p>
                  <p className="mt-1 text-sm text-muted">{exerciseAdherence.eligibleSessionCount} of {exerciseAdherence.eligibleSessionCount + exerciseAdherence.unavailableSessionCount} completed workouts have qualifying adherence data.</p>
                </>
              ) : (
                <p className="mt-3 text-4xl font-bold">N/A</p>
              )}
            </section>

            <section className="mb-10">
              <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Training History</p>
              <h2 className="mt-1 text-2xl font-semibold">Monthly record</h2>
              <div className="mt-4 space-y-3">
                {[...history.monthly].reverse().map((record) => (
                  <div key={record.period} className="rounded-2xl border border-line bg-surface p-5 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">{formatMonth(record.period)}</h3>
                      <p className="mt-1 text-sm text-muted">{record.completedWorkouts} completed workouts · {record.trainingDays} training days</p>
                    </div>
                    <div className="mt-3 text-sm text-secondary sm:mt-0 sm:text-right">
                      <p className="font-semibold">{formatDuration(record.prescribedWorkMs)} documented prescribed time</p>
                      {record.prescribedTimeCoveredWorkoutCount !== record.completedWorkouts && (
                        <p className="mt-1 text-muted">Documented for {record.prescribedTimeCoveredWorkoutCount} of {record.completedWorkouts} completed workouts.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

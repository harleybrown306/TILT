import { humanMinutes } from "@/lib/content-discovery";
import AthleteQuickMetrics from "@/components/dashboard/athlete-quick-metrics";
import { athleteSidebar, AthleteIdentity, AccountControls } from "@/components/dashboard/athlete-workspace";
import DashboardShell, { type SidebarItem } from "@/components/dashboard/dashboard-shell";
import AthleteTrends from "@/components/dashboard/athlete-trends";
import MyWorkouts from "@/components/dashboard/my-workouts";
import { athleteWorkoutLists } from "@/lib/athlete-dashboard-layout";
import { dashboardRange } from "@/lib/dashboard-window-metrics";
import { readAllRows } from "@/lib/training-assignment";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "@/components/sign-out-button";
import CoachSetupGuidance from "@/components/coach-setup-guidance";
import {
  isCompleted,
  type AthleteDashboardSession,
} from "@/lib/athlete-dashboard";
import {
  athleteExerciseAdherenceInput,
  type AthleteAdherenceAttemptRow,
} from "@/lib/athlete-exercise-adherence";
import {
  calculateExerciseAdherence,
  type ExerciseAdherence,
} from "@/lib/exercise-adherence";
import { attendanceStatus, formatScheduledDate, localDate } from "@/lib/team-attendance";
import { createClient } from "@/lib/supabase/server";
import { loadMyFamilyAthleteContexts, resolveActiveAthleteContext } from "@/lib/my-athlete-contexts-server";
import { createOperationalReference, logOperationalFailure } from "@/lib/operational-log";
import type { CoachSetupTeam } from "@/lib/coach-setup";
import { limitedBetaEnabled } from "@/lib/limited-beta";
import { listNavigationPrograms } from "@/lib/program-navigation-server";

type Team = { id: string; name: string };
type Membership = {
  id: string;
  role: "coach" | "assistant_coach" | "athlete";
  team_id: string;
  teams: Team | Team[] | null;
};
type Related<T> = T | T[] | null;
type Result = {
  id: string;
  training_session_id: string;
  athlete_id: string;
  completed_at: string;
};
type Prescription = {
  workout_name: string;
  prescribed_work_ms: number;
  prescribed_total_ms: number;
  schema_version: number;
  step_count: number;
};
type PerformedVariant = { selected_variant: "assigned" | "challenge" };
type Attempt = {
  workout_result_id: string | null;
  training_session_id: string;
  athlete_id: string;
  finalization_state: string;
  measurement_version: number;
  measurement_quality: string;
  prescribed_step_count: number;
  completed_work_blocks: number;
  skipped_work_blocks: number;
};
type SessionRow = {
  id: string;
  team_id: string;
  athlete_id: string;
  scheduled_date: string;
  status: string;
  teams: Related<Team>;
  training_session_prescriptions: Related<Prescription>;
  training_session_challenge_prescriptions: Related<Prescription>;
  training_session_performed_variants: Related<PerformedVariant>;
  workout_results: Related<Result>;
  workout_session_attempts: Related<Attempt>;
};

type AthleteDashboardSessionWithAdherence = AthleteDashboardSession & {
  exerciseAdherence: ExerciseAdherence;
  exerciseAdherenceInput: ReturnType<typeof athleteExerciseAdherenceInput>;
};

function one<T>(value: Related<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function sessionStatus(session: AthleteDashboardSession, today: string) {
  return attendanceStatus(
    {
      scheduledDate: session.scheduledDate,
      storedStatus: session.status,
      completedAt: session.completedAt,
    },
    today
  );
}

function StatusPill({ status }: { status: string }) {
  const tone =
    status === "completed"
      ? "bg-subtle text-emphasis"
      : status === "pending"
        ? "bg-warning-surface text-warning"
        : status === "upcoming"
          ? "bg-subtle text-secondary"
          : "bg-subtle text-secondary";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${tone}`}>
      {status}
    </span>
  );
}

function TrainingCard({
  session,
  today,
  recent = false,
}: {
  session: AthleteDashboardSessionWithAdherence;
  today: string;
  recent?: boolean;
}) {
  const status = sessionStatus(session, today);
  const prescribedMinutes =
    session.prescribedWorkMs === null ? null : humanMinutes(session.prescribedWorkMs / 60_000);

  return (
    <div className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold text-emphasis">
            {formatScheduledDate(session.scheduledDate)}
          </p>
          <StatusPill status={status} />
        </div>
        <h3 className="mt-3 text-xl font-semibold">{session.workoutName}</h3>
        <p className="mt-1 text-sm text-muted">{session.teamName}</p>
        {recent && session.performedVariant === "challenge" && (
          <p className="mt-2 text-sm font-semibold text-emphasis">Challenge</p>
        )}
        {recent && (
          <>
            <p className="mt-2 text-sm text-muted">
              {prescribedMinutes === null
                ? "Prescribed minutes unavailable for this session."
                : `${prescribedMinutes} prescribed work`}
              {session.completedAt
                ? ` · Completed ${new Intl.DateTimeFormat("en-US", {
                    timeZone: "America/Chicago",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  }).format(new Date(session.completedAt))}`
                : ""}
            </p>
            <p className="mt-2 text-sm text-muted">
              {session.exerciseAdherence.available
                ? `Exercise adherence: ${session.exerciseAdherence.completedBlocks} of ${session.exerciseAdherence.prescribedBlocks} prescribed work blocks completed (${Math.round(session.exerciseAdherence.percentage)}%)`
                : "Exercise adherence: N/A"}
            </p>
          </>
        )}
      </div>
      <Link
        href={`/training/${session.id}`}
        className={`rounded-lg px-5 py-3 text-center font-semibold transition ${
          isCompleted(session)
            ? "border border-control text-secondary hover:bg-subtle"
            : "bg-action text-on-action hover:bg-action-hover"
        }`}
      >
        {isCompleted(session) ? "View workout" : "Start workout"}
      </Link>
    </div>
  );
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ athlete?: string; access?: string; range?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  const limitedBeta = limitedBetaEnabled();

  const { athlete: requestedAthleteId, access, range: requestedRange } = await searchParams;
  const familyContexts = await loadMyFamilyAthleteContexts();
  const athleteResolution = resolveActiveAthleteContext(familyContexts, requestedAthleteId);
  const activeContext = athleteResolution.status === "selected" ? athleteResolution.context : null;

  const [
    { data: profile },
    { data: memberships, error: membershipError },
    { data: rows, error: sessionError },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name,platform_role").eq("id", user.id).single(),
    supabase
      .from("team_memberships")
      .select("id,role,team_id,teams(id,name)")
      .eq("user_id", user.id),
    activeContext ? readAllRows<SessionRow>((from, to) => supabase
      .from("training_sessions")
      .select(
        "id,team_id,athlete_id,scheduled_date,status,teams(id,name),training_session_prescriptions(workout_name,prescribed_work_ms,prescribed_total_ms,schema_version,step_count),training_session_challenge_prescriptions(workout_name,prescribed_work_ms,prescribed_total_ms,schema_version,step_count),training_session_performed_variants(selected_variant),workout_results(id,training_session_id,athlete_id,completed_at),workout_session_attempts(workout_result_id,training_session_id,athlete_id,finalization_state,measurement_version,measurement_quality,prescribed_step_count,completed_work_blocks,skipped_work_blocks)"
      )
      .eq("athlete_id", activeContext.athleteId)
      .order("scheduled_date", { ascending: true })
      .order("id", { ascending: true }).range(from, to)).then(data => ({ data, error: null }), () => ({ data: null, error: { message: "Training history unavailable" } })) : Promise.resolve({ data: [], error: null }),
  ]);

  if (membershipError) {
    logOperationalFailure({
      reference: createOperationalReference(),
      surface: "dashboard_load",
      code: "dashboard_membership_load_failed",
    });
  }
  if (sessionError) {
    logOperationalFailure({
      reference: createOperationalReference(),
      surface: "dashboard_load",
      code: "dashboard_session_load_failed",
    });
  }

  const teamMemberships = (memberships ?? []) as Membership[];
  const coachMemberships = teamMemberships.filter(
    (membership) => membership.role === "coach" || membership.role === "assistant_coach"
  );
  const { programs, failed: programLinksFailed } = await listNavigationPrograms(supabase);
  if (!membershipError && athleteResolution.status === "none" && !requestedAthleteId && coachMemberships.length === 0 && programs.length) {
    redirect(programs.length === 1 ? `/programs/${programs[0].program_id}` : "/programs");
  }
  const loadPlanAvailability = async (kind: "coach" | "template") => {
    try {
      const query = supabase
        .from("training_plans")
        .select("id")
        .eq("kind", kind)
        .eq("status", "active")
        .limit(1);
      const { data, error } = kind === "coach"
        ? await query.eq("visibility", "private").eq("owner_user_id", user.id)
        : await query.eq("visibility", "public");
      return error ? null : Boolean(data?.length);
    } catch {
      return null;
    }
  };
  const [hasActivePlan, hasPublishedTemplate, rosterCounts] = coachMemberships.length
    ? await Promise.all([
        loadPlanAvailability("coach"),
        loadPlanAvailability("template"),
        Promise.all(coachMemberships.map(async (membership) => {
          try {
            const { data, error } = await supabase.rpc(
              "list_my_team_rostered_athlete_identities",
              { p_team_id: membership.team_id },
            );
            if (error || !Array.isArray(data)) return null;
            return data.filter((athlete) => athlete && typeof athlete === "object" && (athlete as { status?: unknown }).status === "active").length;
          } catch {
            return null;
          }
        })),
      ])
    : [null, null, [] as Array<number | null>];
  const coachSetupTeams: CoachSetupTeam[] = coachMemberships.map((membership, index) => ({
    teamId: membership.team_id,
    teamName: one(membership.teams)?.name ?? "Team",
    role: membership.role as CoachSetupTeam["role"],
    activeAthleteCount: rosterCounts[index] ?? null,
    hasActivePlan,
    hasPublishedTemplate,
  }));
  const sessions: AthleteDashboardSessionWithAdherence[] = ((rows ?? []) as SessionRow[]).map((row) => {
    const team = one(row.teams);
    const assignedPrescription = one(row.training_session_prescriptions);
    const challengePrescription = one(row.training_session_challenge_prescriptions);
    const prescription = one(row.training_session_performed_variants)?.selected_variant === "challenge"
      ? challengePrescription
      : assignedPrescription;
    const result = one(row.workout_results);
    const attempts = Array.isArray(row.workout_session_attempts)
      ? row.workout_session_attempts
      : row.workout_session_attempts
        ? [row.workout_session_attempts]
        : [];
    const adherenceSource = {
      sessionId: row.id,
      athleteId: row.athlete_id,
      result: result
        ? {
            id: result.id,
            trainingSessionId: result.training_session_id,
            athleteId: result.athlete_id,
          }
        : null,
      attempts: attempts.map((attempt): AthleteAdherenceAttemptRow => ({
        workoutResultId: attempt.workout_result_id,
        trainingSessionId: attempt.training_session_id,
        athleteId: attempt.athlete_id,
        finalizationState: attempt.finalization_state,
        measurementVersion: attempt.measurement_version,
        measurementQuality: attempt.measurement_quality,
        prescribedStepCount: attempt.prescribed_step_count,
        completedWorkBlocks: attempt.completed_work_blocks,
        skippedWorkBlocks: attempt.skipped_work_blocks,
      })),
      prescription: prescription
        ? {
            sessionId: row.id,
            schemaVersion: prescription.schema_version,
            stepCount: prescription.step_count,
          }
        : null,
    };
    const adherenceInput = athleteExerciseAdherenceInput(adherenceSource);

    return {
      id: row.id,
      teamId: row.team_id,
      teamName: team?.name ?? "Team",
      scheduledDate: row.scheduled_date,
      status: row.status,
      workoutName: prescription?.workout_name ?? "Assigned workout",
      performedVariant: one(row.training_session_performed_variants)?.selected_variant ?? "assigned",
      completedAt: result?.completed_at ?? null,
      prescribedWorkMs: prescription?.prescribed_work_ms ?? null,
      prescribedTotalMs: prescription?.prescribed_total_ms ?? null,
      exerciseAdherence: calculateExerciseAdherence(adherenceInput),
      exerciseAdherenceInput: adherenceInput,
    };
  });
  const today = localDate(new Date());
  const range = dashboardRange(requestedRange);
  const todayTraining = sessions.filter((session) => session.scheduledDate === today && !isCompleted(session));
  const workoutLists = athleteWorkoutLists(sessions);
  const displayName = profile?.full_name || user.email || "TILT User";
  const home = activeContext ? `/?athlete=${encodeURIComponent(activeContext.athleteId)}` : "/";
  const sidebar: SidebarItem[] = activeContext ? athleteSidebar(activeContext.athleteId) : [{ label: "Dashboard", href: home, current: true }];
  if (!activeContext) {
    for (const membership of coachMemberships) sidebar.push({ label: one(membership.teams)?.name ?? "Team workspace", href: `/teams/${membership.team_id}` });
    for (const program of programs) sidebar.push({ label: program.program_name, href: `/programs/${program.program_id}` });
  }


  return (
    <DashboardShell items={sidebar} context={activeContext ? "Athlete workspace" : "Your workspace"} identity={activeContext ? <AthleteIdentity name={activeContext.displayName} /> : undefined} account={<AccountControls athleteId={activeContext?.athleteId} />}><main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-5 sm:mb-10 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <BrandLogo />
            <h1 className="mt-2 break-words text-3xl font-bold sm:text-4xl">Welcome, {displayName}</h1>
            <p className="mt-3 text-muted">Your Time Interval Lacrosse Training dashboard.</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-4">
            {!limitedBeta && <Link href="/athletes/new" className="font-semibold text-emphasis">Add athlete</Link>}
            {activeContext && (
              <Link href={`/training-resume?athlete=${encodeURIComponent(activeContext.athleteId)}`} className="inline-flex min-h-11 items-center font-semibold text-emphasis">View Full History</Link>
            )}
            {!limitedBeta && activeContext?.relationshipRole === "guardian" && activeContext.canManage && (
              <Link href={`/athletes/${encodeURIComponent(activeContext.athleteId)}/guardians`} className="font-semibold text-emphasis">Manage guardians</Link>
            )}
            {!limitedBeta && activeContext?.canManage && (
              <Link href={`/athletes/${encodeURIComponent(activeContext.athleteId)}/child-login`} className="font-semibold text-emphasis">Manage child login</Link>
            )}
            {!limitedBeta && profile?.platform_role === "admin" && (
              <Link href="/admin" className="font-semibold text-emphasis">Admin</Link>
            )}
            {!activeContext && <SignOutButton />}
          </div>
        </header>

        {access === "family-management-unavailable" && <p role="alert" className="mb-6 rounded-xl border border-control bg-surface p-4 text-secondary">You no longer have permission to manage that family access.</p>}

        {athleteResolution.status === "unauthorized_request" || athleteResolution.status === "ambiguous_context" ? (
          <section className="mb-10 rounded-2xl border border-line bg-surface p-6" aria-labelledby="athlete-context-error">
            <h2 id="athlete-context-error" className="text-2xl font-semibold">Training profile unavailable</h2>
            <p className="mt-2 text-muted">This training profile cannot be used with this account context.</p>
            <Link href="/" className="mt-4 inline-block font-semibold text-emphasis hover:text-emphasis">Return to dashboard</Link>
          </section>
        ) : athleteResolution.status === "none" ? (
          limitedBeta && coachMemberships.length > 0 ? null : <section className="mb-10 rounded-2xl border border-line bg-surface p-6" aria-labelledby="no-athlete-context">
            <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Training</p>
            <h2 id="no-athlete-context" className="mt-2 text-2xl font-semibold">{limitedBeta ? "Your beta workspace" : "Training is not set up yet"}</h2>
            <p className="mt-2 text-muted">{limitedBeta ? "Your account is active. If you expected a team or Program workspace here, contact the TILT beta owner to review your approved access." : "Team membership by itself does not create training access. Add an athlete for your family, or ask a team manager for a family invitation."}</p>
          </section>
        ) : activeContext && (
          <>
            {access === "child-login-claimed" && activeContext.relationshipRole === "self" && <p role="status" className="mb-6 rounded-xl border border-strong bg-subtle p-4 text-emphasis">Child login is active. You now have self access to this training profile.</p>}
            {access === "guardian-invitation-accepted" && activeContext.relationshipRole === "guardian" && <p role="status" className="mb-6 rounded-xl border border-strong bg-subtle p-4 text-emphasis">Guardian access is active. You can view this athlete&apos;s training as a guardian.</p>}
            {!limitedBeta && <section className="mb-8 rounded-2xl border border-line bg-surface p-6" aria-labelledby="active-training-context">
              <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Training context</p>
              <h2 id="active-training-context" className="mt-2 text-2xl font-semibold">
                {activeContext.relationshipRole === "self" ? "Your training" : `Viewing ${activeContext.displayName} as guardian`}
              </h2>
              <p className="mt-2 text-sm text-muted">
                {activeContext.relationshipRole === "self"
                  ? "You are viewing your own training context."
                  : `You are viewing ${activeContext.displayName}'s training as their guardian.`}
              </p>
            </section>}
            {familyContexts.length > 1 && <nav className="mb-8" aria-label="Training profile"><p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Choose training profile</p><p className="mt-1 text-sm text-muted">The selected profile is highlighted below.</p><div className="mt-3 flex flex-wrap gap-3">{familyContexts.map((context) => <Link key={context.athleteId} href={`/?athlete=${encodeURIComponent(context.athleteId)}`} aria-current={context.athleteId === activeContext.athleteId ? "page" : undefined} aria-label={`${context.displayName}: ${context.relationshipRole === "self" ? "your training" : "guardian view"}${context.athleteId === activeContext.athleteId ? ", selected" : ""}`} className={`rounded-lg px-4 py-2 text-sm font-semibold ${context.athleteId === activeContext.athleteId ? "bg-action text-on-action" : "border border-control text-secondary hover:bg-subtle"}`}><span className="block">{context.displayName}</span><span className={`mt-1 block text-xs ${context.athleteId === activeContext.athleteId ? "text-secondary" : "text-muted"}`}>{context.relationshipRole === "self" ? "Your training" : "Guardian view"}</span></Link>)}</div></nav>}
            <section id="athlete-training" className="mb-10">
              <p className="mb-3 text-sm text-muted">Daily Streak · Unavailable</p>
              <h2 className="mt-1 text-2xl font-semibold">{activeContext.relationshipRole === "self" ? "Today's Training" : `${activeContext.displayName}'s Training Today`}</h2>
              <p className="mt-1 text-sm text-muted">{activeContext.relationshipRole === "self" ? "What you need to complete today." : `Training scheduled for ${activeContext.displayName}.`}</p>
              <div className="mt-4 space-y-4">
                {sessionError ? <p role="status">Assigned training could not be loaded. Reload to try again.</p> : todayTraining.length ? todayTraining.map((session) => (
                  <TrainingCard key={session.id} session={session} today={today} />
                )) : (
                  <div className="rounded-2xl border border-line bg-surface p-6">
                    <p className="font-medium">You&apos;re caught up for today.</p>
                    <p className="mt-1 text-sm text-muted">No unfinished training is scheduled for today.</p>
                  </div>
                )}
              </div>
            </section>

            <AthleteQuickMetrics sessions={sessions} today={today} unavailable={Boolean(sessionError)} />

            <AthleteTrends records={sessions.map(session => ({ id: session.id, scheduledDate: session.scheduledDate, cancelled: session.status === "cancelled", completed: Boolean(session.completedAt), prescribedWorkMs: session.prescribedWorkMs, exerciseAdherenceInput: session.exerciseAdherenceInput }))} today={today} range={range} athleteId={activeContext.athleteId} unavailable={Boolean(sessionError)} />

            <MyWorkouts key={activeContext.athleteId} unavailable={Boolean(sessionError)} upcoming={workoutLists.upcoming.map(session => <TrainingCard key={session.id} session={session} today={today} />)} completed={workoutLists.completed.map(session => <TrainingCard key={session.id} session={session} today={today} recent />)} historyHref={`/training-resume?athlete=${encodeURIComponent(activeContext.athleteId)}`} />
          </>
        )}

        <CoachSetupGuidance
          canCreateTeam={profile?.platform_role === "admin"}
          limitedBeta={limitedBeta}
          teams={coachSetupTeams}
        />

        {programLinksFailed ? <p role="status" className="mb-8 rounded-xl border border-control bg-surface p-4 text-secondary">Program links could not be loaded. Reload the page to try again.</p> : programs.length > 0 && <section className="mb-10"><h2 className="text-2xl font-semibold">Your Programs</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{programs.map(program=><Link key={program.program_id} href={`/programs/${program.program_id}`} className="rounded-2xl border border-line bg-surface p-6 hover:border-strong"><p className="text-sm text-emphasis">Program director</p><h3 className="mt-2 text-xl font-semibold">{program.program_name}</h3><p className="mt-3 text-sm text-muted">Open Program overview</p></Link>)}</div></section>}

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold">{activeContext ? "Your Teams" : "Your teams"}</h2>
              <p className="mt-1 text-sm text-muted">Your experience depends on your role within each team.</p>
            </div>
            {!limitedBeta && profile?.platform_role === "admin" && <Link href="/teams/new" className="rounded-xl bg-action px-5 py-3 font-semibold text-on-action hover:bg-action-hover">Create Team</Link>}
          </div>
          {teamMemberships.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface p-6 text-muted">You are not currently a member of a team.</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {teamMemberships.map((membership) => {
                const team = one(membership.teams);
                const teamCard = <>
                  <p className="text-sm font-semibold uppercase tracking-wide text-emphasis">{membership.role.replace("_", " ")}</p>
                  <h3 className="mt-2 text-xl font-semibold">{team?.name ?? "Unnamed team"}</h3>
                </>;
                if (membership.role === "athlete" && !activeContext) return (
                  <article key={membership.id} className="rounded-2xl border border-line bg-surface p-6">
                    {teamCard}
                    <p className="mt-3 text-sm text-muted">{limitedBeta ? "Contact the TILT beta owner to review your approved training access." : "Team membership is active. Training will appear after a family invitation or another supported athlete setup."}</p>
                  </article>
                );
                return (
                  <Link key={membership.id} href={membership.role === "athlete" ? home + "#athlete-training" : `/teams/${membership.team_id}`} className="block rounded-2xl border border-line bg-surface p-6 transition hover:border-strong hover:bg-subtle">
                    {teamCard}
                    {membership.role === "athlete" && <p className="mt-3 text-sm text-muted">Weekly team training volume is unavailable. Teammate activity is private.</p>}
                    <p className="mt-3 text-sm text-muted">{membership.role === "athlete" ? "Open current training context" : "Open team management dashboard"}</p>
                  </Link>
                );
              })}
            </div>
          )}
          {coachMemberships.length === 0 && !activeContext && !limitedBeta && <p className="mt-4 text-sm text-muted">Join a team through a closed-beta invitation to get started.</p>}
        </section>
      </div>
    </main></DashboardShell>
  );
}

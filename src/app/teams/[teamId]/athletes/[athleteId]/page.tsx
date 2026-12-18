import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { navigationLoginPath } from "@/lib/auth-continuation";
import {
  athleteExerciseAdherenceInput,
  type AthleteAdherenceAttemptRow,
} from "@/lib/athlete-exercise-adherence";
import { calculateExerciseAdherence, type ExerciseAdherence } from "@/lib/exercise-adherence";
import { createOperationalReference, logOperationalFailure } from "@/lib/operational-log";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{
    teamId: string;
    athleteId: string;
  }>;
};

type RosteredAthlete = { athlete_id: string; display_name: string };

type StaffFeedback = {
  scheduled_date: string;
  workout_name: string | null;
  q1_response_state: "selected" | "none" | "skipped";
  selected_exercise_label: string | null;
  coach_note: string | null;
};

type Workout = {
  id: string;
  name: string;
};

type Related<T> = T | T[] | null;

type Result = {
  id: string;
  training_session_id: string;
  athlete_id: string | null;
  athlete_user_id: string | null;
};

type Prescription = {
  schema_version: number;
  step_count: number;
};

type Attempt = {
  workout_result_id: string | null;
  training_session_id: string;
  athlete_id: string | null;
  athlete_user_id: string | null;
  finalization_state: string;
  measurement_version: number;
  measurement_quality: string;
  prescribed_step_count: number;
  completed_work_blocks: number;
  skipped_work_blocks: number;
};

type TrainingSession = {
  id: string;
  athlete_id: string | null;
  athlete_user_id: string | null;
  scheduled_date: string;
  status: string;
  workouts: Related<Workout>;
  workout_results: Related<Result>;
  workout_session_attempts: Related<Attempt>;
  training_session_prescriptions: Related<Prescription>;
  training_session_challenge_prescriptions: Related<Prescription>;
  training_session_performed_variants: Related<{ selected_variant: "assigned" | "challenge" }>;
};

type TrainingSessionWithAdherence = TrainingSession & {
  exerciseAdherence: ExerciseAdherence;
};

function getOne<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

export default async function AthleteDetailPage({
  params,
}: PageProps) {
  const { teamId, athleteId } = await params;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(navigationLoginPath(`/teams/${teamId}/athletes/${athleteId}`));
  }

  const [
    { data: team, error: teamError },
    { data: rawAthletes, error: athleteError },
  ] = await Promise.all([
    supabase
      .from("teams")
      .select("id, name")
      .eq("id", teamId)
      .single(),

    supabase.rpc("list_my_team_rostered_athlete_identities", { p_team_id: teamId }),
  ]);

  if (teamError || !team) {
    notFound();
  }

  const athlete = ((rawAthletes ?? []) as RosteredAthlete[]).find(
    (candidate) => candidate.athlete_id === athleteId
  );

  if (athleteError || !athlete) {
    notFound();
  }

  const feedbackRequest = supabase.rpc("list_my_team_athlete_workout_feedback", {
    p_team_id: teamId,
    p_athlete_id: athleteId,
  });

  // The roster projection authorizes through the canonical team-analytics
  // VIEW boundary and proves durable team containment before session reads.
  // It grants no management or training-action capability.
  const sessionRequest = supabase
    .from("training_sessions")
    .select(`
      id,
      athlete_id,
      athlete_user_id,
      scheduled_date,
      status,
      workouts (
        id,
        name
      ),
      workout_results (
        id,
        training_session_id,
        athlete_id,
        athlete_user_id
      ),
      workout_session_attempts (
        workout_result_id,
        training_session_id,
        athlete_id,
        athlete_user_id,
        finalization_state,
        measurement_version,
        measurement_quality,
        prescribed_step_count,
        completed_work_blocks,
        skipped_work_blocks
      ),
      training_session_prescriptions (
        schema_version,
        step_count
      ),
      training_session_challenge_prescriptions (
        schema_version,
        step_count
      ),
      training_session_performed_variants (
        selected_variant
      )
    `)
    .eq("team_id", teamId)
    .eq("athlete_id", athleteId)
    .order("scheduled_date", { ascending: false });

  const [
    { data: feedback, error: feedbackError },
    { data: sessions, error: sessionError },
  ] = await Promise.all([feedbackRequest, sessionRequest]);

  if (feedbackError) {
    logOperationalFailure({
      reference: createOperationalReference(),
      surface: "athlete_detail_load",
      code: "athlete_feedback_load_failed",
    });
  }

  if (sessionError) {
    logOperationalFailure({
      reference: createOperationalReference(),
      surface: "athlete_detail_load",
      code: "athlete_sessions_load_failed",
    });
  }

  const athleteSessions: TrainingSessionWithAdherence[] = ((sessions ?? []) as TrainingSession[]).map((session) => {
    const sessionAthleteId = session.athlete_id ?? session.athlete_user_id ?? athleteId;
    const result = getOne(session.workout_results);
    const prescription = getOne(session.training_session_performed_variants)?.selected_variant === "challenge"
      ? getOne(session.training_session_challenge_prescriptions)
      : getOne(session.training_session_prescriptions);
    const attempts = Array.isArray(session.workout_session_attempts)
      ? session.workout_session_attempts
      : session.workout_session_attempts
        ? [session.workout_session_attempts]
        : [];
    const adherenceInput = athleteExerciseAdherenceInput({
      sessionId: session.id,
      athleteId: sessionAthleteId,
      result: result
        ? {
            id: result.id,
            trainingSessionId: result.training_session_id,
            athleteId: result.athlete_id ?? sessionAthleteId,
          }
        : null,
      attempts: attempts.map((attempt): AthleteAdherenceAttemptRow => ({
        workoutResultId: attempt.workout_result_id,
        trainingSessionId: attempt.training_session_id,
        athleteId: attempt.athlete_id ?? sessionAthleteId,
        finalizationState: attempt.finalization_state,
        measurementVersion: attempt.measurement_version,
        measurementQuality: attempt.measurement_quality,
        prescribedStepCount: attempt.prescribed_step_count,
        completedWorkBlocks: attempt.completed_work_blocks,
        skippedWorkBlocks: attempt.skipped_work_blocks,
      })),
      prescription: prescription
        ? {
            sessionId: session.id,
            schemaVersion: prescription.schema_version,
            stepCount: prescription.step_count,
          }
        : null,
    });

    return {
      ...session,
      exerciseAdherence: calculateExerciseAdherence(adherenceInput),
    };
  });

  const scheduledSessions = athleteSessions.filter(
    (session) => session.status !== "completed"
  );

  const completedSessions = athleteSessions.filter(
    (session) => session.status === "completed"
  );

  const totalSessions = athleteSessions.length;

  const completionRate =
    totalSessions === 0
      ? 0
      : Math.round((completedSessions.length / totalSessions) * 100);

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl"><BrandMasthead />
        <Link
          href={`/teams/${teamId}`}
          className="text-sm font-medium text-emphasis hover:text-emphasis"
        >
          ← Back to {team.name}
        </Link>

        <header className="mt-8 mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
            Athlete Profile
          </p>

          <h1 className="mt-2 text-4xl font-bold">
            {athlete.display_name || "Unnamed athlete"}
          </h1>

          <p className="mt-3 text-muted">
            {team.name} training activity and adherence.
          </p>
        </header>

        <section className="mb-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface p-6">
            <p className="text-sm text-muted">
              Scheduled
            </p>

            <p className="mt-2 text-3xl font-bold">
              {scheduledSessions.length}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6">
            <p className="text-sm text-muted">
              Completed
            </p>

            <p className="mt-2 text-3xl font-bold">
              {completedSessions.length}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6">
            <p className="text-sm text-muted">
              Completion rate
            </p>

            <p className="mt-2 text-3xl font-bold">
              {completionRate}%
            </p>
          </div>
        </section>

        <section className="mb-10" aria-labelledby="feedback-heading">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
              Feedback
            </p>

            <h2 id="feedback-heading" className="mt-1 text-2xl font-semibold">
              Post-workout feedback
            </h2>

            <p className="mt-1 text-sm text-muted">
              Feedback submitted by this athlete after completed workouts.
            </p>
          </div>

          {(feedback as StaffFeedback[] | null)?.length ? (
            <div className="space-y-4">
              {(feedback as StaffFeedback[]).map((item, index) => (
                <article
                  key={`${item.scheduled_date}-${index}`}
                  className="rounded-2xl border border-line bg-surface p-6"
                >
                  <p className="text-sm font-semibold text-emphasis">
                    {formatDate(item.scheduled_date)}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold">
                    {item.workout_name ?? "Assigned workout"}
                  </h3>
                  <p className="mt-3 text-sm text-secondary">
                    {item.q1_response_state === "selected"
                      ? `Most challenging: ${item.selected_exercise_label ?? "Selected exercise"}`
                      : item.q1_response_state === "none"
                        ? "Most challenging: None"
                        : "Most challenging: Skipped"}
                  </p>
                  {item.coach_note && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-secondary">
                      {item.coach_note}
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-surface p-6 text-muted">
              No post-workout feedback has been submitted yet.
            </div>
          )}
        </section>

        <section className="mb-10">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
              Training
            </p>

            <h2 className="mt-1 text-2xl font-semibold">
              Assigned Workouts
            </h2>

            <p className="mt-1 text-sm text-muted">
              All scheduled and completed training for this athlete.
            </p>
          </div>

          {athleteSessions.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface p-6 text-muted">
              No training sessions have been assigned yet.
            </div>
          ) : (
            <div className="space-y-4">
              {athleteSessions.map((session) => {
                const workout = getOne(session.workouts);

                return (
                  <div
                    key={session.id}
                    className="rounded-2xl border border-line bg-surface p-6"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="text-sm font-semibold text-emphasis">
                            {formatDate(session.scheduled_date)}
                          </p>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                              session.status === "completed"
                                ? "bg-subtle text-emphasis"
                                : "bg-subtle text-secondary"
                            }`}
                          >
                            {session.status.replace("_", " ")}
                          </span>
                        </div>

                        <h3 className="mt-3 text-xl font-semibold">
                          {workout?.name ?? "Assigned workout"}
                        </h3>
                        {session.status === "completed" && (
                          <p className="mt-2 text-sm text-muted">
                            {session.exerciseAdherence.available
                              ? `Exercise adherence: ${session.exerciseAdherence.completedBlocks} of ${session.exerciseAdherence.prescribedBlocks} prescribed work blocks completed (${Math.round(session.exerciseAdherence.percentage)}%)`
                              : "Exercise adherence: N/A"}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/training/${session.id}`}
                        className="rounded-lg border border-control px-5 py-3 text-center text-sm font-semibold text-secondary transition hover:bg-subtle"
                      >
                        View workout
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

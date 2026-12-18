"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { rememberWorkoutCompletionFocus } from "@/lib/workout-focus";
import { completeTrainingSession } from "@/lib/complete-training-session";
import { remainingMs, type WorkoutStep } from "@/lib/workout-session-state";
import { useWorkoutSession } from "./use-workout-session";
import ExerciseVideo, { safeVideoUrl } from "./exercise-video";
import { useWorkoutAudio } from "./use-workout-audio";

type WorkoutPlayerProps = {
  workoutName: string;
  sessionId: string;
  actorUserId: string;
  athleteId: string;
  workoutId: string;
  steps: WorkoutStep[];
  familiarExerciseIds?: string[] | null;
};

function formatClock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export default function WorkoutPlayer({ workoutName, sessionId, actorUserId, athleteId, workoutId, steps: prescribedSteps, familiarExerciseIds = null }: WorkoutPlayerProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const audio = useWorkoutAudio();
  const input = useMemo(() => ({ workoutName, sessionId, actorUserId, athleteId, workoutId, steps: prescribedSteps }), [workoutName, sessionId, actorUserId, athleteId, workoutId, prescribedSteps]);
  const { checkpoint, ready, warning, run, flush, finalizeAttempt } = useWorkoutSession(input, { onStateTransition: audio.handleTransition });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [pendingReview, setPendingReview] = useState<{ phase: "work" | "rest"; index: number; stepId: string } | null>(null);
  const [openReview, setOpenReview] = useState<{ stepId: string; name: string; url: string } | null>(null);
  const savingRef = useRef(false);
  const reviewRequestClaim = useRef(false);
  const reviewTrigger = useRef<HTMLButtonElement | null>(null);
  const reviewClose = useRef<HTMLButtonElement | null>(null);
  const focusReviewClose = useRef(false);
  const restoreReviewTrigger = useRef(false);
  const [savedContext, setSavedContext] = useState<string | null>(null);
  const savedRef = useRef<string | null>(null);
  const completionContext = `${sessionId}:${actorUserId}:${athleteId}`;
  const canonicalSaved = savedContext === completionContext;
  const workspace = useRef<HTMLDivElement | null>(null);
  const phaseHeading = useRef<HTMLHeadingElement | null>(null);
  const startFocus = useRef(false);
  const lastFocusedControl = useRef<HTMLElement | null>(null);
  const previousPhase = useRef(checkpoint?.phase);
  const steps = checkpoint?.steps ?? prescribedSteps;
  const phase = checkpoint?.phase ?? "ready";
  const currentStepIndex = checkpoint?.index ?? 0;
  const currentStep = steps[currentStepIndex];
  const isPaused = checkpoint?.pausedAt != null;
  const timeRemaining = checkpoint ? Math.ceil(remainingMs(checkpoint, checkpoint.logicalNow) / 1000) : 0;
  const nextVideoUrl = safeVideoUrl(steps[currentStepIndex + 1]?.videoUrl);
  const expected = { index: currentStepIndex, phase, paused: isPaused };
  const reviewIndex = phase === "work" ? currentStepIndex : phase === "rest" ? currentStepIndex + 1 : -1;
  const reviewStep = reviewIndex >= 0 ? steps[reviewIndex] : undefined;
  const reviewUrl = safeVideoUrl(reviewStep?.videoUrl);
  const storageWarning = warning ? <p role="status" className="mb-4 text-sm text-warning">{warning}</p> : null;
  function startWorkout() { startFocus.current = true; audio.unlock(); void run("begin"); }
  function trackFocus(event: React.FocusEvent<HTMLDivElement>) { lastFocusedControl.current = event.target; }
  function trackBlur(event: React.FocusEvent<HTMLDivElement>) {
    // A removed control loses browser focus to body. Retain it only for that
    // replacement; an intentional move elsewhere must never steal focus back.
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) lastFocusedControl.current = null;
    else if (!event.relatedTarget && event.target.isConnected) lastFocusedControl.current = null;
  }
  useEffect(() => {
    const was = previousPhase.current;
    previousPhase.current = phase;
    const heading = phaseHeading.current;
    if (!heading || typeof document === "undefined") return;
    const active = document.activeElement;
    const inside = Boolean(active && workspace.current?.contains(active));
    const removedControl = lastFocusedControl.current && !lastFocusedControl.current.isConnected && active === document.body;
    const starting = startFocus.current && phase !== "ready";
    const finishing = was !== "finished" && phase === "finished" && (inside || removedControl);
    if (starting) startFocus.current = false;
    if (!(starting && (inside || active === document.body)) && !finishing) return;
    // The accepted session boundary can temporarily conceal the whole page.
    // Do not focus or scroll its inert contents during session verification.
    if (heading.closest("[inert]") || heading.getClientRects().length === 0) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start" });
  }, [phase]);
  function skipPhase() { void run("skip", expected); }
  function requestReview() {
    if (!reviewStep || !reviewUrl || reviewRequestClaim.current || pendingReview || openReview || (phase !== "work" && phase !== "rest")) return;
    const request = { phase, index: currentStepIndex, stepId: reviewStep.id } as const;
    if (isPaused) { focusReviewClose.current = true; setOpenReview({ stepId: reviewStep.id, name: reviewStep.exerciseName, url: reviewUrl }); return; }
    reviewRequestClaim.current = true; setPendingReview(request);
    void run("pause", expected).catch(() => {
      reviewRequestClaim.current = false;
      setPendingReview((current) => current === request ? null : current);
    });
  }
  useEffect(() => {
    if (!pendingReview || !checkpoint) return;
    queueMicrotask(() => {
      if (checkpoint.phase !== pendingReview.phase || checkpoint.index !== pendingReview.index) { reviewRequestClaim.current = false; setPendingReview(null); return; }
      if (checkpoint.pausedAt === null) return;
      const targetIndex = checkpoint.phase === "work" ? checkpoint.index : checkpoint.index + 1;
      const target = checkpoint.steps[targetIndex]; const url = safeVideoUrl(target?.videoUrl);
      if (!target || target.id !== pendingReview.stepId || !url) { reviewRequestClaim.current = false; setPendingReview(null); return; }
      focusReviewClose.current = true; setOpenReview({ stepId: target.id, name: target.exerciseName, url }); reviewRequestClaim.current = false; setPendingReview(null);
    });
  }, [checkpoint, pendingReview]);
  useEffect(() => {
    if (openReview && focusReviewClose.current) { reviewClose.current?.focus(); focusReviewClose.current = false; }
    if (!openReview && restoreReviewTrigger.current) { reviewTrigger.current?.focus(); restoreReviewTrigger.current = false; }
  }, [openReview]);
  useEffect(() => {
    if (!openReview || !checkpoint || checkpoint.phase === "finished") { if (openReview && checkpoint?.phase === "finished") queueMicrotask(() => setOpenReview(null)); return; }
    const targetIndex = checkpoint.phase === "work" ? checkpoint.index : checkpoint.phase === "rest" ? checkpoint.index + 1 : -1;
    if (targetIndex < 0 || checkpoint.steps[targetIndex]?.id !== openReview.stepId) queueMicrotask(() => setOpenReview(null));
  }, [checkpoint, openReview]);

  async function finishWorkout() {
    if (savingRef.current || savedRef.current === completionContext || !checkpoint || checkpoint.finalized) return;
    rememberWorkoutCompletionFocus(sessionId, workspace.current);
    savingRef.current = true; setIsSaving(true); setSaveError("");
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user || user.id !== actorUserId) throw new Error("Unable to verify your signed-in account.");
      await completeTrainingSession(supabase, sessionId);
      savedRef.current = completionContext; setSavedContext(completionContext);
      // Result is committed first. Telemetry/recovery failure cannot undo it.
      await run("finalize").catch(() => {});
      await Promise.race([finalizeAttempt().catch(() => {}), new Promise<void>((resolve) => window.setTimeout(resolve, 2000))]);
      void flush(); router.push(`/training/${sessionId}`); router.refresh();
    } catch (error) { rememberWorkoutCompletionFocus(sessionId, null); setSaveError(error instanceof Error ? error.message : "Unable to save workout. Retry safely."); }
    finally { savingRef.current = false; setIsSaving(false); }
  }

  const announcement = phase === "ready" ? "Ready to begin workout."
    : phase === "finished" ? (canonicalSaved ? "Workout saved." : isSaving ? "Saving workout." : "Timer finished. Review and save your workout.")
    : `${isPaused ? "Paused. " : ""}${phase === "rest" ? "Rest" : `Work: ${currentStep?.exerciseName ?? "Exercise"}`}. Exercise ${currentStepIndex + 1} of ${steps.length}.`;
  const phaseStatus = <p data-workout-announcement role="status" aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</p>;
  const focusProps = { ref: workspace, onFocusCapture: trackFocus, onBlurCapture: trackBlur };

  if (!ready) return <p className="text-muted">Loading workout recovery...</p>;
  if (steps.length === 0) {
    return (
      <div data-workout-surface className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">
        This workout does not contain any exercises.
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <div {...focusProps} data-workout-surface className="rounded-2xl border border-strong bg-surface p-8 text-center">
        {phaseStatus}
        {storageWarning}
        <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
          {canonicalSaved ? "Workout saved" : "Timer finished"}
        </p>

        <h2 ref={phaseHeading} tabIndex={-1} className="mt-3 text-3xl font-bold outline-offset-4 focus-visible:outline-2 focus-visible:outline-emphasis">
          {canonicalSaved ? "Saved successfully" : isSaving ? "Saving workout..." : saveError ? "Workout not saved" : "Review and save"}
        </h2>

        <p className="mt-3 text-muted">
          {canonicalSaved ? `${workoutName} is saved. Feedback is optional.` : isSaving ? "Wait for confirmation before leaving this page." : "The timer has ended. Save your workout to record the result."}
        </p>
        {!canonicalSaved && Boolean(checkpoint?.inferredTransitions) && <p className="mt-3 text-sm text-warning">The timer advanced while you were away. Review what you did before saving.</p>}
        {!canonicalSaved && checkpoint?.finalized && <p className="mt-3 text-sm text-warning">Reopen this workout to confirm its saved status. <a className="underline" href={`/training/${sessionId}`}>Reopen workout</a></p>}

        {saveError && (
          <div role="alert" className="mt-5 rounded-lg border border-danger bg-danger-surface p-3 text-sm text-danger">
            {saveError}
          </div>
        )}

        <button
          type="button"
          onClick={finishWorkout}
          disabled={isSaving || canonicalSaved || Boolean(checkpoint?.finalized)}
          className="mt-8 w-full rounded-xl bg-action px-6 py-4 font-bold text-on-action transition hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {canonicalSaved ? "Workout saved" : isSaving ? "Saving workout..." : "Save workout"}
        </button>
      </div>
    );
  }

  if (phase === "ready") {
    return (
      <div {...focusProps} data-workout-surface className="rounded-2xl border border-line bg-surface p-8 text-center">
        {phaseStatus}
        {storageWarning}
        <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
          Ready
        </p>

        <h2 className="mt-3 text-3xl font-bold">
          {workoutName}
        </h2>

        <p className="mt-3 text-muted">
          {steps.length} {steps.length === 1 ? "exercise" : "exercises"} ready.
        </p>

        <button
          type="button"
          onClick={startWorkout}
          className="mt-8 w-full rounded-xl bg-action px-6 py-4 text-lg font-bold text-on-action transition hover:bg-action-hover"
        >
          Begin workout
        </button>
      </div>
    );
  }

  return (
    <div {...focusProps} data-workout-surface className="rounded-2xl border border-line bg-surface p-8">
      {phaseStatus}
      <div className="flex items-center justify-between">
        {storageWarning}
        <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
          {phase === "work" ? "Work" : "Rest"}
        </p>

        <p className="text-sm text-muted">
          Exercise {currentStepIndex + 1} of {steps.length}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          aria-pressed={audio.soundEnabled}
          aria-label={audio.soundEnabled ? "Turn workout sound off" : "Turn workout sound on"}
          onClick={() => audio.setEnabled(!audio.soundEnabled)}
          className="rounded-lg border border-control px-3 py-2 text-sm font-semibold transition hover:bg-subtle"
        >
          Sound: {!audio.soundEnabled ? "Off" : audio.audioAvailability === "available" ? "On" : audio.audioAvailability === "enabling" ? "Enabling" : "Unavailable"}
        </button>
        {audio.soundEnabled && audio.audioAvailability === "unavailable" && <>
          <p role="status" className="text-sm text-secondary">Sound unavailable</p>
          <button type="button" onClick={audio.unlock} className="rounded-lg border border-control px-3 py-2 text-sm font-semibold hover:bg-subtle">Enable sound</button>
        </>}
      </div>

      <p className="mt-2 text-right text-sm text-secondary">Keep TILT visible and your screen unlocked for cues. Follow the timer when sound is off or unavailable.</p>

      {openReview ? (
        <section className="mt-6 rounded-xl border border-control p-4" aria-label={`Demo for ${openReview.name}`}>
          <p className="font-semibold">Review demo: {openReview.name}</p>
          <ExerciseVideo url={openReview.url} />
          <button ref={reviewClose} type="button" onClick={() => { restoreReviewTrigger.current = true; setOpenReview(null); }} className="mt-4 rounded-lg border border-control px-4 py-2 font-semibold">Close demo</button>
        </section>
      ) : (
        <div className="mt-4 flex justify-end">
          {reviewStep && reviewUrl && <button ref={reviewTrigger} type="button" onClick={requestReview} disabled={Boolean(pendingReview)} aria-label={`Review demo for ${reviewStep.exerciseName}`} className="rounded-lg border border-control px-3 py-2 text-sm font-semibold transition hover:bg-subtle disabled:opacity-60">Review demo</button>}
        </div>
      )}

      <div className="py-10 text-center">
        <h2 ref={phaseHeading} tabIndex={-1} className="text-3xl font-bold outline-offset-4 focus-visible:outline-2 focus-visible:outline-emphasis">
          {phase === "rest"
            ? "Rest"
            : currentStep.exerciseName}
        </h2>

        {phase === "work" && familiarExerciseIds !== null && !familiarExerciseIds.includes(currentStep.exerciseId) && <p className="mt-2 text-sm font-semibold tracking-wide text-emphasis" aria-label="New exercise">NEW</p>}

        {phase === "work" && currentStep.offHand && (
          <p className="mt-2 font-semibold text-emphasis">
            Off hand
          </p>
        )}

        {phase === "work" && currentStep.notes && (
          <p className="mx-auto mt-4 max-w-xl text-muted">
            {currentStep.notes}
          </p>
        )}

        {phase === "rest" && (
          <p className="mt-3 text-muted">
            Next:{" "}
            {currentStepIndex + 1 < steps.length
              ? steps[currentStepIndex + 1].exerciseName
              : "Review and save"}
          </p>
        )}

        {phase === "rest" && !openReview && nextVideoUrl && <video aria-hidden="true" className="hidden" muted playsInline preload="metadata" src={nextVideoUrl} />}
        {phase === "work" && !openReview && <ExerciseVideo key={currentStep.id} url={safeVideoUrl(currentStep.videoUrl)} />}

        <div role="timer" aria-live="off" aria-label={`${phase === "work" ? "Work" : "Rest"} time remaining`} className="mt-10 text-7xl font-bold tabular-nums sm:text-8xl">
          {formatClock(timeRemaining)}
        </div>

        {isPaused && (
          <p className="mt-4 font-semibold text-warning">
            Paused
          </p>
        )}
      </div>

      {openReview && <p id="workout-demo-resume-help" className="mb-3 text-sm text-secondary">Close demo before resuming the timer.</p>}
      {isPaused && <p className="mb-3 text-sm text-secondary">Skipping ends this interval and starts the next one.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void run(isPaused ? "resume" : "pause", expected)}
          disabled={Boolean(openReview)}
          aria-describedby={openReview ? "workout-demo-resume-help" : undefined}
          className="rounded-xl border border-control px-6 py-4 font-semibold transition hover:bg-subtle disabled:cursor-not-allowed disabled:border-strong disabled:bg-subtle disabled:text-secondary"
        >
          {isPaused ? "Resume" : "Pause"}
        </button>

        <button
          type="button"
          onClick={skipPhase}
          className="rounded-xl border border-control px-6 py-4 font-semibold text-secondary transition hover:bg-subtle"
        >
          {phase === "rest" ? "Skip rest" : "Skip work"}
        </button>
      </div>
    </div>
  );
}

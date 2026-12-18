"use client";

import { useState } from "react";
import Link from "next/link";
import ContentLibrary from "@/components/dashboard/content-library";
import WorkoutEditorForm, { type WorkoutEditorExercise, type WorkoutEditorInitial, type WorkoutEditorSelection } from "@/components/dashboard/workout-editor-form";
import type { LibraryExercise } from "@/lib/content-library-server";

export type TrainingWorkspaceWorkout = {
  id: string;
  name: string;
  description: string | null;
  difficulty: "novice" | "intermediate" | "advanced";
  visibility: "private" | "team" | "public";
  selectedExercises: WorkoutEditorSelection[];
};

function editorInitial(workout: TrainingWorkspaceWorkout): WorkoutEditorInitial {
  return {
    name: workout.name,
    description: workout.description ?? "",
    difficulty: workout.difficulty,
    visibility: workout.visibility,
    selectedExercises: workout.selectedExercises,
  };
}

export default function TrainingWorkspace({
  teamId,
  role,
  exercises,
  workouts,
}: {
  teamId: string;
  role: "coach" | "assistant_coach";
  exercises: LibraryExercise[];
  workouts: TrainingWorkspaceWorkout[];
}) {
  const [view, setView] = useState<"workouts" | "exercises">("workouts");
  const [editor, setEditor] = useState<"create" | TrainingWorkspaceWorkout | null>(null);
  const editorExercises: WorkoutEditorExercise[] = exercises.map((exercise) => ({
    id: exercise.id,
    name: exercise.name,
    category: exercise.category,
    skills: exercise.skills,
    difficulty: exercise.difficulty,
  }));
  const isCoach = role === "coach";
  const label = isCoach ? "Coach Training" : "Assistant Training";

  return <>
    <header><p className="text-sm font-semibold uppercase tracking-widest text-emphasis">{isCoach ? "Coach workspace" : "Assistant workspace"}</p><h1 className="mt-3 text-3xl font-bold">{label}</h1><p className="mt-3 max-w-3xl text-muted">Use your existing authorized content library in this team context. This page does not expand either role&apos;s access.</p></header>
    <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Training libraries">{(["workouts", "exercises"] as const).map((value) => <button key={value} type="button" role="tab" aria-selected={view === value} aria-controls={`training-${value}`} onClick={() => setView(value)} className={`min-h-11 rounded-xl border px-5 py-3 font-semibold ${view === value ? "border-foreground bg-action text-on-action" : "border-control bg-surface hover:bg-subtle"}`}>{value === "workouts" ? "Workouts" : "Exercises"}</button>)}</div>
    {view === "workouts" ? <section id="training-workouts" role="tabpanel" aria-label="Workout library" className="mt-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">Workout Library</h2><p className="mt-2 text-sm text-muted">Review workouts available to your current authorization. Draft composition is local-only until the transactional save workflow is approved.</p></div><button type="button" onClick={() => setEditor("create")} className="min-h-11 rounded-xl bg-action px-5 py-3 font-semibold text-on-action hover:bg-action-hover">Create Workout</button></div>{workouts.length ? <div className="content-grid mt-5">{workouts.map((workout) => <article className="rounded-2xl border border-line bg-surface p-5" key={workout.id}><p className="text-sm capitalize text-muted">{workout.difficulty} · {workout.visibility}</p><h3 className="mt-2 text-xl font-semibold">{workout.name}</h3><p className="mt-3 text-sm text-muted">{workout.description || "Description not available."}</p><p className="mt-3 text-sm text-muted">{workout.selectedExercises.length} {workout.selectedExercises.length === 1 ? "selected exercise" : "selected exercises"}</p><button type="button" onClick={() => setEditor(workout)} className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Review workout form</button></article>)}</div> : <div className="mt-5 rounded-2xl border border-line bg-surface p-6 text-muted">No authorized workouts are available to this account yet.</div>}</section> : <section id="training-exercises" role="tabpanel" aria-label="Exercise library" className="mt-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">Exercise Library</h2><p className="mt-2 text-sm text-muted">Review only the exercises available to your existing role. Workout cards are hidden while you are in this view.</p></div><Link className="inline-flex min-h-11 items-center rounded-xl border border-control bg-surface px-5 py-3 font-semibold hover:bg-subtle" href={`/teams/${teamId}/training/exercises/new`}>Create Exercise</Link></div><div className="mt-5"><ContentLibrary exercises={exercises} workouts={[]} section="exercise" /></div></section>}
    {editor && <WorkoutEditorForm exercises={editorExercises} initial={editor === "create" ? undefined : editorInitial(editor)} canShareWithTeam={isCoach} onClose={() => setEditor(null)} />}
  </>;
}


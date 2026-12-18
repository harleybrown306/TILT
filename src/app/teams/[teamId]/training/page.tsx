import { notFound } from "next/navigation";
import { requirePlanCoach } from "@/lib/training-plans-server";
import { readAllRows } from "@/lib/training-assignment";
import { discoverableWorkout } from "@/lib/content-discovery";
import { loadContentLibrary, type LibraryExercise } from "@/lib/content-library-server";
import TrainingWorkspace, { type TrainingWorkspaceWorkout } from "@/components/dashboard/training-workspace";
import type { WorkoutEditorSelection } from "@/components/dashboard/workout-editor-form";

type AuthoringWorkout = {
  id: string;
  name: string;
  description: string | null;
  difficulty: string;
  visibility: string;
  source_id: string | null;
};

type AuthoringExercise = Pick<LibraryExercise, "id" | "name" | "category" | "difficulty" | "skills">;

type AuthoringStep = {
  id: string;
  workout_id: string;
  exercise_id: string | null;
  position: number;
  duration_seconds: number | null;
  rest_seconds: number | null;
  off_hand: boolean;
  exercise_snapshot: { exercise_name?: string } | null;
  exercises: AuthoringExercise | AuthoringExercise[] | null;
};

function difficulty(value: string): TrainingWorkspaceWorkout["difficulty"] {
  return value === "intermediate" || value === "advanced" ? value : "novice";
}

function visibility(value: string): TrainingWorkspaceWorkout["visibility"] {
  return value === "team" || value === "public" ? value : "private";
}

export default async function TrainingPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const { supabase, role } = await requirePlanCoach(teamId).catch(() => notFound());
  const [library, authoringWorkouts, authoredSteps] = await Promise.all([
    loadContentLibrary(supabase),
    readAllRows<AuthoringWorkout>((from, to) => supabase.from("workouts")
      .select("id,name,description,difficulty,visibility,source_id").order("name").order("id").range(from, to)),
    readAllRows<AuthoringStep>((from, to) => supabase.from("workout_exercises")
      .select("id,workout_id,exercise_id,position,duration_seconds,rest_seconds,off_hand,exercise_snapshot,exercises(id,name,category,difficulty,skills)")
      .order("workout_id").order("position").order("id").range(from, to)),
  ]);
  const visibleWorkoutIds = new Set(library.workouts.map((workout) => workout.id));
  const metadata = new Map(authoringWorkouts.filter(discoverableWorkout).map((workout) => [workout.id, workout]));
  const exerciseById = new Map(library.exercises.map((exercise) => [exercise.id, exercise]));
  const selections = new Map<string, WorkoutEditorSelection[]>();
  for (const step of authoredSteps) {
    if (!visibleWorkoutIds.has(step.workout_id)) continue;
    const direct = Array.isArray(step.exercises) ? step.exercises[0] : step.exercises;
    const exercise = direct ?? (step.exercise_id ? exerciseById.get(step.exercise_id) : undefined);
    const list = selections.get(step.workout_id) ?? [];
    list.push({
      id: step.id,
      exerciseId: step.exercise_id,
      name: exercise?.name ?? step.exercise_snapshot?.exercise_name ?? "Exercise name unavailable",
      category: exercise?.category ?? null,
      skills: exercise?.skills ?? [],
      durationSeconds: step.duration_seconds ?? 0,
      restSeconds: step.rest_seconds ?? 0,
      offHand: step.off_hand,
    });
    selections.set(step.workout_id, list);
  }
  const workouts: TrainingWorkspaceWorkout[] = library.workouts.map((workout) => {
    const source = metadata.get(workout.id);
    return {
      id: workout.id,
      name: workout.name,
      description: workout.description,
      difficulty: difficulty(source?.difficulty ?? workout.difficulty),
      visibility: visibility(source?.visibility ?? "private"),
      selectedExercises: selections.get(workout.id) ?? [],
    };
  });
  return <main className="min-h-screen bg-background px-6 py-10"><div className="mx-auto max-w-6xl"><TrainingWorkspace teamId={teamId} role={role} exercises={library.exercises} workouts={workouts} /></div></main>;
}

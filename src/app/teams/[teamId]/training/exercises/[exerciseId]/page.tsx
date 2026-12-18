import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requirePlanCoach } from "@/lib/training-plans-server";
import { isUuid } from "@/lib/training-assignment";
import { discoverableExercise } from "@/lib/content-discovery";
import type { ExerciseFields } from "@/lib/exercise-editor";
import ExerciseEditorForm from "@/components/dashboard/exercise-editor-form";
import ExerciseVideo from "@/components/workout/exercise-video";
import { safeExerciseMediaUrl } from "@/lib/exercise-media";
import { saveExercise } from "../actions";
export default async function ExerciseEditorPage({ params }: { params: Promise<{ teamId: string; exerciseId: string }> }) {
  const { teamId, exerciseId } = await params;
  const { supabase, user } = await requirePlanCoach(teamId).catch(() => notFound());
  const id = exerciseId === "new" ? randomUUID() : exerciseId;
  if (!isUuid(id)) notFound();
  let initial: (ExerciseFields & { updated_at: string }) | undefined;
  if (exerciseId !== "new") {
    const { data, error } = await supabase.from("exercises").select("*").eq("id", id).eq("owner_user_id", user.id).eq("team_id", teamId).is("source_system", null).is("source_id", null).single();
    if (error || !data || !discoverableExercise(data)) notFound();
    initial = data;
  }
  return <main className="min-h-screen bg-background px-6 py-10"><div className="mx-auto max-w-3xl"><Link className="inline-flex min-h-11 items-center font-semibold" href={`/teams/${teamId}/training`}>← Training</Link><h1 className="mt-5 text-3xl font-bold">{initial ? "Edit exercise" : "Create exercise"}</h1><p className="mt-3 text-muted">Your native exercise in this team context. Saving does not change previously assigned prescriptions.</p><ExerciseEditorForm action={saveExercise.bind(null, teamId, id)} initial={initial} version={initial?.updated_at} />{initial && <section className="mt-10 rounded-2xl border border-line bg-surface p-6"><h2 className="text-xl font-semibold">Saved preview: {initial.name}</h2><p className="mt-3 whitespace-pre-wrap">{initial.instructions}</p><p className="mt-3 whitespace-pre-wrap text-muted">{initial.explanation}</p><ExerciseVideo key={initial.video_url} url={safeExerciseMediaUrl(initial.video_url)} /></section>}</div></main>;
}

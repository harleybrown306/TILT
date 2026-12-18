"use server";
import { revalidatePath } from "next/cache";
import { requirePlanCoach } from "@/lib/training-plans-server";
import { isUuid } from "@/lib/training-assignment";
import { exerciseFields, type ExerciseActionState, type ExerciseFields } from "@/lib/exercise-editor";

export async function saveExercise(teamId: string, id: string, previous: ExerciseActionState, form: FormData): Promise<ExerciseActionState> {
  if (previous.status === "saved") return previous;
  let checkHref: string | undefined;
  try {
    if (!isUuid(id)) throw new Error("Invalid exercise.");
    const fields = exerciseFields(form);
    const { supabase, user } = await requirePlanCoach(teamId);
    const { data: current, error: readError } = await supabase.from("exercises").select("id,owner_user_id,team_id,source_system,source_id,updated_at").eq("id", id).maybeSingle();
    if (readError) throw new Error("Unable to check this exercise. Reload before saving.");
    if (current && (current.owner_user_id !== user.id || current.team_id !== teamId || current.source_system !== null || current.source_id !== null)) throw new Error("Only your own native exercises in this team context can be changed here.");
    const expected = form.get("version");
    if (current && (typeof expected !== "string" || expected !== current.updated_at)) throw new Error("This exercise has changed. Reload before editing it.");
    if (!current && expected) throw new Error("This exercise is no longer available. Reload before editing.");
    const payload = { ...fields, team_id: teamId, owner_user_id: user.id };
    // A single row statement; never changes source provenance, workouts or prescriptions.
    checkHref = `/teams/${teamId}/training/exercises/${id}`;
    const write = current ? supabase.from("exercises").update(fields).eq("id", id).eq("owner_user_id", user.id).eq("updated_at", current.updated_at)
      : supabase.from("exercises").insert({ id, ...payload });
    const { data: saved, error } = await write.select("id").single();
    if (error || saved?.id !== id) throw new Error("Save could not be confirmed. Reload this exercise before retrying; do not create a second copy.");
    const { data: readback, error: readbackError } = await supabase.from("exercises").select("*").eq("id", id).single();
    if (readbackError || !readback || readback.owner_user_id !== user.id || readback.team_id !== teamId || Object.entries(fields).some(([key, value]) => JSON.stringify(readback[key as keyof ExerciseFields]) !== JSON.stringify(value))) throw new Error("Save could not be verified. Reload before making further changes.");
    const href = `/teams/${teamId}/training/exercises/${id}`;
    revalidatePath(`/teams/${teamId}/training`);
    revalidatePath(href);
    return { status: "saved", message: "Exercise saved and verified.", href };
  } catch (error) {
    // Controlled messages only; database/provider error contents are never rendered.
    const message = error instanceof Error ? error.message : "Unable to save exercise.";
    const safe = /^(Invalid |Enter a |Use |A field |Deferred |Only your |This exercise |Unable to check |Save could not)/.test(message);
    return { status: "error", message: safe ? message : "Unable to save this exercise. Confirm your team access and reload before retrying.", href: checkHref };
  }
}

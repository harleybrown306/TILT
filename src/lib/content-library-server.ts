import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { readAllRows } from "@/lib/training-assignment";
import { discoverableExercise, discoverableWorkout } from "@/lib/content-discovery";
export type LibraryExercise = { id: string; name: string; category: string | null; difficulty: string; instructions: string | null; explanation: string | null; skills: string[]; video_url: string | null; source_id: string | null };
export type LibraryWorkout = { id: string; name: string; description: string | null; difficulty: string; requires_entitlement: string | null; source_id: string | null };
export async function loadContentLibrary(client: Awaited<ReturnType<typeof createClient>>) {
  // Same actor's RLS-visible discovery only; no service client, identity parameter,
  // execution grants, data writes, or historical metadata inference.
  const [exercises, workouts] = await Promise.all([
    readAllRows<LibraryExercise>((from, to) => client.from("exercises").select("id,name,category,difficulty,instructions,explanation,skills,video_url,source_id").order("name").order("id").range(from, to)),
    readAllRows<LibraryWorkout>((from, to) => client.from("workouts").select("id,name,description,difficulty,requires_entitlement,source_id").order("name").order("id").range(from, to)),
  ]);
  return { exercises: exercises.filter(discoverableExercise), workouts: workouts.filter(discoverableWorkout) };
}

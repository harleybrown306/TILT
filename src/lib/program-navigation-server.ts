import "server-only";
import { notFound } from "next/navigation";
import type { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/training-assignment";
import { requireNavigationSession } from "@/lib/navigation-session-server";

type Client = Awaited<ReturnType<typeof createClient>>;
export type NavigationProgram = { program_id: string; program_name: string; program_kind: string; membership_role: string };

export async function listNavigationPrograms(supabase: Client): Promise<{ programs: NavigationProgram[]; failed: boolean }> {
  try {
    const { data, error } = await supabase.rpc("list_my_programs");
    if (error || !Array.isArray(data)) return { programs: [], failed: true };
    return { programs: data as NavigationProgram[], failed: false };
  } catch { return { programs: [], failed: true }; }
}

export async function loadNavigationProgram(programId: string, destination = `/programs/${programId}`) {
  const { supabase, user } = await requireNavigationSession(destination);
  if (!isUuid(programId)) notFound();
  const { programs, failed } = await listNavigationPrograms(supabase);
  if (failed) throw new Error("Unable to load Programs.");
  const program = programs.find(row => row.program_id === programId);
  if (!program) notFound();
  return { supabase, program, user };
}

export async function loadProgramTeamLinks(supabase: Client, programId: string) {
  const { data, error } = await supabase.from("program_teams").select("team_id,effective_from")
    .eq("program_id", programId).is("effective_to", null).order("effective_from");
  if (error) throw new Error("Unable to load Program team links.");
  const links = (data ?? []) as { team_id: string; effective_from: string }[];
  if (!links.length) return [];
  // Team SELECT RLS determines which names this same signed-in reader can see.
  // Program membership grants no team-staff or athlete-history capability.
  const { data: teams, error: teamError } = await supabase.from("teams").select("id,name").in("id", links.map(link => link.team_id));
  if (teamError) throw new Error("Unable to load permitted team information.");
  const names = new Map((teams ?? []).map((team: { id: string; name: string }) => [team.id, team.name]));
  return links.map(link => ({ ...link, name: names.get(link.team_id) ?? null }));
}

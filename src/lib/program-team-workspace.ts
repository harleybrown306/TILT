import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { readAllRows } from "@/lib/training-assignment";
export type ProgramTeam = { id: string; name: string };
// Navigation eligibility only; reused team readers/actions independently enforce
// their existing staff gates and RLS. No Program role grants are inferred here.
export function eligibleProgramTeams(links: { team_id: string; name: string | null }[], memberships: { team_id: string; role: string }[]) {
  const staff = new Set(memberships.filter(row=>["coach","assistant_coach"].includes(row.role)).map(row=>row.team_id));
  return links.filter(row=>row.name && staff.has(row.team_id)).map(row=>({id:row.team_id,name:row.name!}));
}
export async function loadProgramStaffTeams(client: Awaited<ReturnType<typeof createClient>>, actorId: string, links: { team_id: string; name: string | null }[]) {
  if (!links.length) return [];
  const memberships = await readAllRows<{ team_id: string; role: string }>((from,to)=>client.from("team_memberships").select("team_id,role").eq("user_id",actorId).in("team_id",links.map(row=>row.team_id)).in("role",["coach","assistant_coach"]).order("id").range(from,to));
  return eligibleProgramTeams(links,memberships);
}

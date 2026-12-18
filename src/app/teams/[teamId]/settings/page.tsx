import { notFound } from "next/navigation";
import Link from "next/link";
import { requirePlanCoach } from "@/lib/training-plans-server";
export default async function TeamSettings({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const { supabase, user } = await requirePlanCoach(teamId).catch(() => notFound());
  const { data, error } = await supabase.from("teams").select("name").eq("id", teamId).single();
  const { data: membership, error: roleError } = await supabase.from("team_memberships").select("role").eq("team_id", teamId).eq("user_id", user.id).single();
  if (error || roleError) throw new Error("Team settings could not be loaded.");
  return <main className="min-h-screen bg-background px-6 py-10"><div className="mx-auto max-w-3xl"><h1 className="text-3xl font-bold">Settings</h1><dl className="mt-6 space-y-4 rounded-2xl border border-line bg-surface p-6"><div><dt className="text-sm text-muted">Team</dt><dd>{data?.name}</dd></div><div><dt className="text-sm text-muted">Your role</dt><dd>{membership?.role?.replaceAll("_", " ")}</dd></div></dl><p className="mt-5 text-muted">Team configuration and enrollment remain managed by the TILT beta owner. These details are read-only.</p><Link className="mt-5 inline-flex min-h-11 items-center font-semibold underline" href="/settings">Account settings and sign out</Link></div></main>;
}

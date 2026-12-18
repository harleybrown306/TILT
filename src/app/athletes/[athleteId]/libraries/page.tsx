import AthleteLibrarySwitcher from "@/components/dashboard/athlete-library-switcher";
import { notFound } from "next/navigation";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { athleteSidebar, AthleteIdentity, AccountControls } from "@/components/dashboard/athlete-workspace";
import ContentLibrary from "@/components/dashboard/content-library";
import { loadContentLibrary } from "@/lib/content-library-server";
import { requireNavigationSession } from "@/lib/navigation-session-server";
import { loadMyFamilyAthleteContexts, resolveActiveAthleteContext } from "@/lib/my-athlete-contexts-server";
export default async function LibrariesPage({ params }: { params: Promise<{ athleteId: string }> }) {
  const { athleteId } = await params;
  const { supabase } = await requireNavigationSession(`/athletes/${encodeURIComponent(athleteId)}/libraries`);
  const selected = resolveActiveAthleteContext(await loadMyFamilyAthleteContexts(), athleteId);
  if (selected.status !== "selected") notFound();
  const library = await loadContentLibrary(supabase);
  return <DashboardShell items={athleteSidebar(athleteId)} context="Athlete workspace" identity={<AthleteIdentity name={selected.context.displayName} />} account={<AccountControls athleteId={athleteId} />}><main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-6xl"><h1 className="text-3xl font-bold">Libraries</h1><p className="mt-3 text-muted">Explore exercises and workouts. Your coach&apos;s assignments stay on Dashboard.</p><AthleteLibrarySwitcher key={athleteId} exercises={<ContentLibrary {...library} section="exercise" />} workouts={<ContentLibrary {...library} section="workout" />} /></div></main></DashboardShell>;
}

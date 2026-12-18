import Link from "next/link";
import { notFound } from "next/navigation";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { AccountControls, AthleteIdentity, athleteSidebar } from "@/components/dashboard/athlete-workspace";
import { requireNavigationSession } from "@/lib/navigation-session-server";
import { loadMyFamilyAthleteContexts, resolveActiveAthleteContext } from "@/lib/my-athlete-contexts-server";
export default async function AccountSettings({ searchParams }: { searchParams: Promise<{ athlete?: string }> }) {
  const { athlete } = await searchParams;
  const { supabase, user } = await requireNavigationSession("/settings");
  const selected = resolveActiveAthleteContext(await loadMyFamilyAthleteContexts(), athlete);
  if (selected.status === "unauthorized_request" || selected.status === "ambiguous_context") notFound();
  const context = selected.status === "selected" ? selected.context : null;
  const { data, error } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
  if (error) throw new Error("Account settings could not be loaded.");
  return <DashboardShell items={context ? athleteSidebar(context.athleteId) : [{ label: "Dashboard", href: "/" }]} context="Account" identity={context ? <AthleteIdentity name={context.displayName} /> : undefined} account={<AccountControls athleteId={context?.athleteId} />}><main className="min-h-screen bg-background px-6 py-10"><div className="mx-auto max-w-3xl"><h1 className="text-3xl font-bold">Settings</h1><dl className="mt-6 space-y-5 rounded-2xl border border-line bg-surface p-6"><div><dt className="text-sm text-muted">Account name</dt><dd>{data?.full_name || "Not set"}</dd></div><div><dt className="text-sm text-muted">Sign-in email</dt><dd className="break-words">{user.email}</dd></div></dl><p className="mt-6 text-muted">Account details are read-only here. Contact the TILT beta owner for help with approved account changes.</p><Link className="mt-5 inline-flex min-h-11 items-center font-semibold" href={context ? `/?athlete=${encodeURIComponent(context.athleteId)}` : "/"}>Return to Dashboard</Link></div></main></DashboardShell>;
}

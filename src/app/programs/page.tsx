import DashboardShell from "@/components/dashboard/dashboard-shell";
import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import SignOutButton from "@/components/sign-out-button";
import { requireNavigationSession } from "@/lib/navigation-session-server";
import { listNavigationPrograms } from "@/lib/program-navigation-server";

export default async function ProgramsPage() {
  const { supabase } = await requireNavigationSession("/programs");
  const { programs, failed } = await listNavigationPrograms(supabase);
  if (failed) throw new Error("Unable to load Programs.");
  return <DashboardShell context="Program workspaces" items={[{label:"Account dashboard",href:"/"},{label:"Your Programs",href:"/programs",current:true}]}><main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-5xl"><BrandMasthead />
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4"><div><Link href="/" className="inline-flex min-h-11 items-center text-emphasis">Your dashboard</Link><h1 className="mt-4 text-3xl font-bold sm:text-4xl">Your Programs</h1><p className="mt-3 text-muted">Open a Program where you have an approved director role.</p></div><SignOutButton /></header>
    {programs.length ? <div className="grid gap-4 sm:grid-cols-2">{programs.map(program=><Link key={program.program_id} href={`/programs/${program.program_id}`} className="rounded-2xl border border-control bg-surface p-6 hover:border-strong"><p className="text-sm capitalize text-emphasis">{program.program_kind} · {program.membership_role}</p><h2 className="mt-3 text-xl font-semibold">{program.program_name}</h2><p className="mt-4 text-emphasis">Open Program →</p></Link>)}</div> : <section className="rounded-2xl border border-line bg-surface p-6"><h2 className="text-xl font-semibold">No Program workspace available</h2><p className="mt-3 text-muted">If you expected director access, contact the TILT beta owner. Coaching and athlete workspaces remain on your account dashboard.</p><Link href="/" className="mt-4 inline-flex min-h-11 items-center font-semibold text-emphasis">Return to your dashboard</Link></section>}
  </div></main></DashboardShell>;
}

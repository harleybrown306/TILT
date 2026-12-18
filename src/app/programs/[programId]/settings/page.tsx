import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { loadNavigationProgram } from "@/lib/program-navigation-server";

export default async function ProgramSettingsPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  const { program, supabase } = await loadNavigationProgram(programId, `/programs/${programId}/settings`);
  const { data, error } = await supabase.from("programs").select("name,kind,lifecycle").eq("id", programId).maybeSingle();
  if (error || !data) throw new Error("Program details are unavailable.");
  return <main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-3xl"><BrandMasthead /><Link href={`/programs/${programId}`} className="inline-flex min-h-11 items-center text-emphasis">← Back to Program</Link><h1 className="mt-8 text-3xl font-bold">Program details</h1><p className="mt-3 text-muted">{program.program_name}</p><dl className="mt-6 space-y-5 rounded-2xl border border-line bg-surface p-6">{[["Name",data.name],["Type",data.kind],["Status",data.lifecycle]].map(([label,value])=><div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 font-semibold capitalize">{value}</dd></div>)}</dl><p className="mt-6 leading-6 text-muted">These details are read-only in the limited beta. Contact the TILT beta owner to request a change. Staff access, team linking and enrollment controls are not available here.</p></div></main>;
}

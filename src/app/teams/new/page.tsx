import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TeamCreationForm from "./team-form";

export default async function NewTeamPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("platform_role").eq("id", user.id).single();
  if (profileError || profile?.platform_role !== "admin") redirect("/");
  return <main className="min-h-screen bg-background px-6 py-10 text-foreground">
    <div className="mx-auto max-w-2xl"><BrandMasthead />
      <Link href="/" className="text-sm font-medium text-emphasis hover:text-emphasis">← Back to dashboard</Link>
      <header className="my-8">
        <h1 className="text-4xl font-bold">Create Team</h1>
        <p className="mt-3 text-muted">Create your first team or add another team to coach.</p>
      </header>
      <section className="rounded-2xl border border-line bg-surface p-6"><TeamCreationForm /></section>
    </div>
  </main>;
}

import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddAthleteForm from "./athlete-form";

export default async function NewAthletePage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return <main className="min-h-screen bg-background px-6 py-10 text-foreground">
    <div className="mx-auto max-w-2xl"><BrandMasthead />
      <Link href="/" className="text-sm font-medium text-emphasis hover:text-emphasis">← Back to dashboard</Link>
      <header className="my-8">
        <h1 className="text-4xl font-bold">Add athlete</h1>
        <p className="mt-3 text-muted">Add another athlete to your family&apos;s training profiles.</p>
      </header>
      <section className="rounded-2xl border border-line bg-surface p-6"><AddAthleteForm /></section>
    </div>
  </main>;
}

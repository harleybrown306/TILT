import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requirePlatformAdmin } from "@/lib/admin-training-templates-server";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  try { await requirePlatformAdmin(); } catch { redirect("/"); }
  return <main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-5xl"><BrandMasthead />
    <Link href="/" className="text-sm text-emphasis">← Back to dashboard</Link>
    <div className="mt-8">{children}</div>
  </div></main>;
}

import { Suspense } from "react";
import ProgramShell from "@/components/dashboard/program-shell";
// Only navigation context is retained; each page still authorizes independently.
export default async function ProgramLayout({ children, params }: { children: React.ReactNode; params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  return <Suspense fallback={<p role="status">Loading Program workspace…</p>}><ProgramShell programId={programId}>{children}</ProgramShell></Suspense>;
}

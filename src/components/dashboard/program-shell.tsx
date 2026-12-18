"use client";
import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import DashboardShell, { programSidebar } from "./dashboard-shell";
import { AccountControls } from "./athlete-workspace";
import { isUuid } from "@/lib/training-assignment";
export default function ProgramShell({ programId, children }: { programId: string; children: ReactNode }) {
  const requested=useSearchParams().get("team");
  const items=programSidebar(programId).map(item=>({...item,documentNavigation:true,href:requested&&isUuid(requested)?item.href+"?team="+encodeURIComponent(requested):item.href}));
  return <DashboardShell context="Program workspace" items={items} account={<AccountControls />}>{children}</DashboardShell>;
}

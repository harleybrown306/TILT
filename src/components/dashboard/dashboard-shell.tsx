import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import DashboardNavigation from "./dashboard-navigation";

export type SidebarItem = { label: string; href: string; current?: boolean; documentNavigation?: boolean; match?: string[] };
export function teamSidebar(teamId: string): SidebarItem[] {
  const base = `/teams/${encodeURIComponent(teamId)}`;
  return [{ label: "Dashboard", href: base }, { label: "Roster", href: base + "/roster", match: [base + "/roster", base + "/groups", base + "/athletes"] }, { label: "Schedule", href: base + "/schedule" }, { label: "Training", href: base + "/training", match: [base + "/training", base + "/plans", base + "/assign"] }, { label: "Settings", href: base + "/settings" }];
}
export function programSidebar(programId: string): SidebarItem[] {
  const base = `/programs/${encodeURIComponent(programId)}`;
  return [{ label: "Dashboard", href: base }, { label: "Roster", href: base + "/roster" }, { label: "Schedule", href: base + "/schedule" }, { label: "Training", href: base + "/training" }, { label: "Settings", href: base + "/settings" }];
}
export default function DashboardShell({ items, context, children, identity, account }: { items: SidebarItem[]; context: string; children: ReactNode; identity?: ReactNode; account?: ReactNode }) {
  return <div className="dashboard-shell"><a className="dashboard-skip" href="#workspace-content">Skip to content</a>
    <aside className="dashboard-sidebar"><Link href="/" aria-label="TILT account dashboard"><BrandLogo /></Link><p className="dashboard-context">{context}</p>{identity}<DashboardNavigation items={items} />{account}<p className="dashboard-beta">Limited beta</p></aside>
    <div className="dashboard-mobile"><Link href="/" aria-label="TILT account dashboard"><BrandLogo /></Link><DashboardNavigation items={items} mobile />{identity}{account}</div>
    <div id="workspace-content" tabIndex={-1} className="dashboard-body">{children}</div>
  </div>;
}

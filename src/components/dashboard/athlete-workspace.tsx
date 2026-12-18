import Link from "next/link";
import SignOutButton from "@/components/sign-out-button";
import type { SidebarItem } from "./dashboard-shell";
export function athleteSidebar(athleteId: string): SidebarItem[] {
  return [{ label: "Dashboard", href: `/?athlete=${encodeURIComponent(athleteId)}` }, { label: "Libraries", href: `/athletes/${encodeURIComponent(athleteId)}/libraries` }];
}
export function AthleteIdentity({ name }: { name: string }) {
  return <div className="dashboard-identity"><span className="text-xs text-muted">Current athlete</span><p className="font-semibold break-words">{name}</p></div>;
}
export function AccountControls({ athleteId }: { athleteId?: string }) {
  return <details className="dashboard-account"><summary>Account</summary><div className="space-y-2 p-3"><Link className="flex min-h-11 items-center font-semibold" href={`/settings${athleteId ? `?athlete=${encodeURIComponent(athleteId)}` : ""}`}>Settings</Link><Link className="flex min-h-11 items-center" href="/">Account dashboard</Link><SignOutButton /></div></details>;
}

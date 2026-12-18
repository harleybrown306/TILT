import { AccountControls } from "@/components/dashboard/athlete-workspace";
import DashboardShell, { teamSidebar } from "@/components/dashboard/dashboard-shell";

// Presentation only. Each child page retains its existing server authorization.
export default async function TeamLayout({ children, params }: { children: React.ReactNode; params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  return <DashboardShell context="Team workspace" items={teamSidebar(teamId)} account={<AccountControls />}>{children}</DashboardShell>;
}

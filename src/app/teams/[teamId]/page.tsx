import TeamDashboardPage, { type TeamDashboardProps } from "@/components/dashboard/team-dashboard-page";
export default async function Page(props: Pick<TeamDashboardProps, "params" | "searchParams">) {
  return TeamDashboardPage(props);
}

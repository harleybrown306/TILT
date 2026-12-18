import TeamSchedulePage, { type TeamScheduleProps } from "@/components/dashboard/team-schedule-page";
export default async function Page(props: Pick<TeamScheduleProps,"params"|"searchParams">) {
  return TeamSchedulePage(props);
}

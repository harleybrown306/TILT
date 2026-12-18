import type { AthleteDashboardSession } from "@/lib/athlete-dashboard";
import { athleteWeek } from "@/lib/athlete-dashboard-layout";
import { humanMinutes } from "@/lib/content-discovery";
import { DashboardWindow } from "./dashboard-windows";
export default function AthleteQuickMetrics({ sessions, today, unavailable }: { sessions: AthleteDashboardSession[]; today: string; unavailable: boolean }) {
  const { start, end, summary } = athleteWeek(sessions, today);
  const volume = unavailable || summary.knownMinutes === null ? "N/A" : humanMinutes(summary.workMs / 60_000) + (summary.missingMinutes ? "+" : "");
  const metrics = [
    ["Weekly Goals", "Unavailable", "Weekly goals are not available yet."],
    ["Weekly Minutes", volume, "Prescribed work in workouts saved this week, including skipped intervals. Not measured active effort. + indicates missing duration data."],
    ["Total Workouts", unavailable ? "N/A" : String(summary.completed.length), "Workouts saved this week, by completion date."],
    ["Weekly Streak", "Unavailable", "A weekly streak measure is not available yet."],
  ];
  return <section id="this-week" className="mb-10" aria-labelledby="this-week-title"><h2 id="this-week-title" className="mb-2 text-xl font-semibold">This Week</h2><p className="mb-4 text-sm text-muted">Monday–Sunday · {start} to {end} · America/Chicago</p><div className="dashboard-window-grid">{metrics.map(([title,value,detail]) => <DashboardWindow key={title} title={title}><p className={value === "Unavailable" ? "dashboard-status inline-block max-w-full" : "dashboard-number"}>{value}</p><p className="dashboard-caption">{detail}</p></DashboardWindow>)}</div></section>;
}

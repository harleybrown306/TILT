import { dashboardWindow, type DashboardRange, type DashboardRecord } from "@/lib/dashboard-window-metrics";
import { humanMinutes } from "@/lib/content-discovery";
import { DashboardWindow, RangeControls } from "./dashboard-windows";
export default function AthleteTrends({ records, today, range, athleteId, unavailable }: { records: DashboardRecord[]; today: string; range: DashboardRange; athleteId: string; unavailable: boolean }) {
  const summary = dashboardWindow(records, today, range), adherence = summary.adherence;
  const value = (input: string | number | null) => unavailable || input === null ? "N/A" : input;
  const windows = [
    ["Adherence", value(adherence.available ? Math.round(adherence.percentage) + "%" : null), adherence.available ? `${adherence.completedBlocks} completed / ${adherence.prescribedBlocks} prescribed blocks; ${adherence.skippedBlocks} skipped. ${adherence.unavailableSessionCount} workout(s) lack measurements.` : "No eligible finalized measurements in this period. Missing data is not zero."],
    ["Minutes", value(summary.knownMinutes === null ? null : humanMinutes(summary.workMs / 60_000) + (summary.missingMinutes ? "+" : "")), "Prescribed work in saved workouts, including skipped intervals; not measured active effort. + indicates missing duration data."],
    ["Skill Breakdown", "Unavailable", "Historical skill and off-hand allocations are not available."],
    ["Ambidexterity", "Unavailable", "Reliable strong-hand and off-hand effort totals are not available."],
    ["Difficulty", "Unavailable", "Historical exercise difficulty is not available."],
    ["Favorites", "Unavailable", "Reliable historical exercise training-time totals are not available."],
    ["Completed Workouts", value(summary.completed.length), "Saved workouts in the selected period, by scheduled date."],
    ["Training Days", value(summary.trainingDays), "Distinct scheduled dates with a saved workout; not a streak."],
  ];
  const maximum = Math.max(1,...summary.buckets.map(row => row.count));
  return <section id="training-overview" className="mb-10" aria-label="Trends"><RangeControls title="Trends" range={range} path="/" athleteId={athleteId} bounded={false} />{unavailable && <p role="status">Training summaries could not be loaded. Reload to try again.</p>}<div className="dashboard-window-grid">{windows.map(([title,number,detail]) => <DashboardWindow key={title} title={String(title)}><p className={number === "Unavailable" ? "dashboard-status inline-block max-w-full" : "dashboard-number"}>{number}</p><p className="dashboard-caption">{detail}</p>{title === "Completed Workouts" && !unavailable && summary.completed.length > 0 && <><div className="dashboard-bars" role="img" aria-label="Saved workouts by scheduled date; exact counts below." style={{gridTemplateColumns:`repeat(${summary.buckets.length},minmax(0,1fr))`}}>{summary.buckets.map(row => <div className="dashboard-bar-column" key={row.start}><span>{row.count}</span><div className="dashboard-bar-track"><div style={{height:`${row.count/maximum*100}%`}} /></div><time dateTime={row.start}>{row.start.slice(5)}</time></div>)}</div><details className="dashboard-data max-w-full overflow-x-auto"><summary>View activity data</summary><table><caption>Saved workouts by scheduled date</caption><thead><tr><th scope="col">Dates</th><th scope="col">Workouts</th></tr></thead><tbody>{summary.buckets.map(row => <tr key={row.start}><th scope="row">{row.start} – {row.end}</th><td>{row.count}</td></tr>)}</tbody></table></details></>}</DashboardWindow>)}</div></section>;
}

import { humanMinutes } from "@/lib/content-discovery";
import type { ReactNode } from "react";
import Link from "next/link";
import { dashboardWindow, type DashboardRange, type DashboardRecord } from "@/lib/dashboard-window-metrics";

export function DashboardWindow({ title, detail, children, wide = false }: { title: string; detail?: string; children: ReactNode; wide?: boolean }) {
  return <section className={`dashboard-window${wide ? " dashboard-window-wide" : ""}`}><header><h2>{title}</h2>{detail && <p>{detail}</p>}</header>{children}</section>;
}
export function RangeControls({ range, path, athleteId, bounded, contextTeam, title = "Training overview" }: { contextTeam?: string; title?: string; range: DashboardRange; path: string; athleteId?: string; bounded: boolean }) {
  return <div className="dashboard-range-row"><div><h2 className="text-xl font-semibold">{title}</h2><p className="mt-1 text-sm text-muted">By scheduled date · America/Chicago{bounded ? " · Last 30 days available" : ""}</p></div><nav aria-label={title === "Trends" ? "Trends date range" : "Progress date range"} className="dashboard-ranges">{(["3", "7", "30", "all"] as const).map(value => {
    const label = value === "all" ? "All Time" : value + "D";
    if (bounded && value === "all") return <span key={value} className="dashboard-range-unavailable" title="All-time team analytics are unavailable in this beta." aria-label="All Time unavailable; team analytics cover the last 30 days">All Time</span>;
    const query = new URLSearchParams({ range: value });
    if (contextTeam) query.set("team", contextTeam);
    if (athleteId) query.set("athlete", athleteId);
    return <Link key={value} href={`${path}?${query}`} aria-current={range === value ? "page" : undefined}>{label}</Link>;
  })}</nav></div>;
}
function NumberWindow({ title, value, detail }: { title: string; value: string | number; detail: string }) {
  return <DashboardWindow title={title}><p className="dashboard-number">{value}</p><p className="dashboard-caption">{detail}</p></DashboardWindow>;
}
export default function DashboardWindows({ records, today, range, path, athleteId, rangePath, contextTeam, staff = false, athletes = [], unavailable = false }: { rangePath?: string; contextTeam?: string; records: DashboardRecord[]; today: string; range: DashboardRange; path: string; athleteId?: string; staff?: boolean; athletes?: { id: string; name: string }[]; unavailable?: boolean }) {
  const summary = dashboardWindow(records, today, range);
  const maximum = Math.max(1, ...summary.buckets.map(bucket => bucket.count));
  const adherence = summary.adherence;
  const metric = (value: string | number | null) => unavailable || value === null ? "N/A" : value;
  return <section id="training-overview" className="mb-10">
    <RangeControls range={range} path={rangePath ?? path} contextTeam={contextTeam} athleteId={athleteId} bounded={staff} />
    {unavailable && <p role="status" className="mb-5 rounded-xl border border-control bg-surface p-4">Training summaries could not be loaded. Reload the page to try again.</p>}
    <div className="dashboard-window-grid">
      <NumberWindow title="Completed Workouts" value={metric(summary.completed.length)} detail="Saved workout results in this window. A saved workout may include skipped intervals." />
      <NumberWindow title="Prescribed Training Minutes" value={metric(summary.knownMinutes === null ? null : `${humanMinutes(summary.workMs / 60_000)}${summary.missingMinutes ? "+" : ""}`)} detail={summary.missingMinutes ? `Known prescribed minutes only; ${summary.missingMinutes} completed workout(s) have no duration snapshot.` : "Prescribed work in saved workouts, including skipped intervals; not measured active time."} />
      <NumberWindow title={staff ? "Team Training Status" : "Training Days"} value={metric(staff ? `${summary.due.filter(row => row.completed).length} / ${summary.due.length}` : summary.trainingDays)} detail={staff ? "Saved / due assignments. Today's unfinished assignments are not yet counted as missed." : "Distinct scheduled dates with a saved workout; not a streak."} />
      <NumberWindow title="Exercise Adherence" value={metric(adherence.available ? `${Math.round(adherence.percentage)}%` : null)} detail={adherence.available ? `${adherence.completedBlocks} completed / ${adherence.prescribedBlocks} prescribed blocks; ${adherence.skippedBlocks} skipped. ${adherence.unavailableSessionCount} workout(s) lack eligible measurements.` : "No eligible finalized measurements in this window. Missing data is not zero."} />
      <DashboardWindow title={staff ? "Team Training Activity" : "Training Activity"} detail={`Saved workouts by scheduled date · ${summary.from} to ${summary.to}`} wide>
        {unavailable ? <p className="dashboard-empty">Activity is unavailable.</p> : summary.completed.length === 0 ? <p className="dashboard-empty">No completed workouts in this period.</p> : <>
          <div className="dashboard-bars" data-dense={summary.buckets.length > 7} role="img" aria-label={`Completed workouts from ${summary.from} to ${summary.to}. Exact counts are in the data table below.`} style={{ gridTemplateColumns: `repeat(${summary.buckets.length}, minmax(0, 1fr))` }}>{summary.buckets.map(bucket => <div key={bucket.start} className="dashboard-bar-column"><span>{bucket.count}</span><div className="dashboard-bar-track"><div style={{ height: `${bucket.count / maximum * 100}%` }} /></div><time dateTime={bucket.start}>{bucket.start.slice(5)}</time></div>)}</div>
          <details className="dashboard-data"><summary>View activity data</summary><table><caption>Completed workouts grouped across the entire selected period</caption><thead><tr><th scope="col">Scheduled dates</th><th scope="col">Workouts</th></tr></thead><tbody>{summary.buckets.map(bucket => <tr key={bucket.start}><th scope="row">{bucket.start}{bucket.end !== bucket.start ? ` – ${bucket.end}` : ""}</th><td>{bucket.count}</td></tr>)}</tbody></table></details>
        </>}
      </DashboardWindow>
      {staff && <DashboardWindow title="Athlete Consistency" detail="Saved / due assignments in the selected window. Not a skill or effort score." wide>
        {athletes.length === 0 ? <p className="dashboard-empty">No active athletes to show.</p> : <ul className="dashboard-athlete-list">{athletes.map(athlete => {
          const due = summary.due.filter(row => row.athleteId === athlete.id);
          return <li key={athlete.id}><Link href={`${path}/athletes/${encodeURIComponent(athlete.id)}`}>{athlete.name}<span className="text-sm text-muted">View athlete →</span></Link><span>{unavailable || due.length === 0 ? "N/A" : `${due.filter(row => row.completed).length} / ${due.length}`}</span></li>;
        })}</ul>}
      </DashboardWindow>}
      {staff && <DashboardWindow title="Recent Athlete Activity" detail="Completed assignments by scheduled date; completion times are not available in this view." wide>
        {summary.completed.length === 0 ? <p className="dashboard-empty">No completed assignments in this period.</p> : <ul className="dashboard-athlete-list">{[...summary.completed].sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate)).slice(0, 5).map(row => <li key={row.id}><span>{row.athleteName || "Former athlete"}<span className="block text-sm text-muted">Scheduled {row.scheduledDate}</span></span><span className="dashboard-status">Completed</span></li>)}</ul>}
      </DashboardWindow>}
      {!staff && [
        ["Weekly Goals", "Goal editing is pending an approved storage contract. No targets have been set here."],
        ["Ambidexterity", "Hand attribution is incomplete. Off-hand prescriptions do not establish an even split or strong-hand effort."],
        ["Difficulty Breakdown", "Historical prescriptions do not retain difficulty metadata. No historical breakdown is available."],
        ["Skill Breakdown", "Historical skill and hand allocations are unavailable. Off-Hand filtering is pending those inputs."],
        ["Monthly Favorites", "Exercise training-time attribution and category snapshots are not available for this analysis."],
      ].map(([title, detail]) => <DashboardWindow key={title} title={title}><p className="dashboard-status">Pending</p><p className="mt-3 text-sm text-muted">{detail}</p></DashboardWindow>)}
    </div>
  </section>;
}

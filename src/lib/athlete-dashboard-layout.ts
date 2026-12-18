import type { AthleteDashboardSession } from "./athlete-dashboard";
import { localDate, shiftDate } from "./team-attendance";
import { dashboardWindow } from "./dashboard-window-metrics";
export function athleteWeek(sessions: AthleteDashboardSession[], today: string) {
  const weekday = new Date(today + "T12:00:00Z").getUTCDay();
  const start = shiftDate(today, -((weekday + 6) % 7));
  const records = sessions.flatMap(row => {
    if (!row.completedAt || row.status === "cancelled" || !Number.isFinite(Date.parse(row.completedAt))) return [];
    const date = localDate(new Date(row.completedAt));
    return date >= start && date <= today ? [{ id: row.id, scheduledDate: date, cancelled: false, completed: true, prescribedWorkMs: row.prescribedWorkMs }] : [];
  });
  return { start, end: shiftDate(start, 6), summary: dashboardWindow(records, today, "all") };
}
export function athleteWorkoutLists<T extends AthleteDashboardSession>(sessions: T[]) {
  return {
    upcoming: sessions.filter(row => !row.completedAt && row.status !== "completed" && row.status !== "cancelled").sort((a,b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.id.localeCompare(b.id)),
    completed: sessions.filter(row => row.completedAt && Number.isFinite(Date.parse(row.completedAt)) && row.status !== "cancelled").sort((a,b) => b.completedAt!.localeCompare(a.completedAt!) || a.id.localeCompare(b.id)),
  };
}

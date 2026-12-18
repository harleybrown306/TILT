import { shiftDate } from "./team-attendance";
export function calendarDays(requested: string | undefined, today: string, view: "month" | "week") {
  const valid = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested + "T12:00:00Z")) && new Date(requested + "T12:00:00Z").toISOString().slice(0, 10) === requested;
  const focus = valid ? requested : today;
  const anchor = view === "month" ? focus.slice(0, 7) + "-01" : focus;
  const weekday = new Date(anchor + "T12:00:00Z").getUTCDay();
  const first = shiftDate(anchor, -(weekday + 6) % 7);
  return { focus, days: Array.from({ length: view === "month" ? 42 : 7 }, (_, index) => shiftDate(first, index)) };
}

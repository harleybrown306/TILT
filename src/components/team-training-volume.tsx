import { displayMinutes } from "@/lib/athlete-dashboard";

export type DailyTrainingVolume = {
  date: string;
  prescribedWorkMs: number;
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}

export default function TeamTrainingVolume({ trend, max }: { trend: DailyTrainingVolume[]; max: number }) {
  const activeDays = trend.filter((item) => item.prescribedWorkMs > 0);
  const inactiveDays = trend.length - activeDays.length;
  const mobileClass = trend.length > 7 ? "md:hidden" : "sm:hidden";
  const desktopClass = trend.length > 7 ? "hidden md:grid" : "hidden sm:grid";

  return (
    <section className="mt-10" aria-labelledby="training-volume-heading">
      <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Training volume</p>
      <h2 id="training-volume-heading" className="mt-1 text-2xl font-semibold">Daily prescribed minutes</h2>
      <p className="mt-2 text-sm text-muted">Minutes shown here come from completed sessions&apos; prescribed work, not measured physical activity.</p>

      {activeDays.length === 0 ? (
        <p role="status" className="mt-4 rounded-2xl border border-line bg-surface p-5 text-muted">No completed prescribed training is recorded in this window.</p>
      ) : (
        <>
          <div className={`mt-4 ${mobileClass}`}>
            <p className="text-sm leading-6 text-muted">{activeDays.length} of {trend.length} dates have completed prescribed training{inactiveDays ? `. ${inactiveDays} ${inactiveDays === 1 ? "date had" : "dates had"} none.` : "."}</p>
            <ul className="mt-4 space-y-2" aria-label="Completed prescribed training by date">
              {[...activeDays].reverse().map((item) => <li key={item.date} className="flex min-h-12 items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3">
                <time dateTime={item.date} className="font-medium text-secondary">{formatDate(item.date)}</time>
                <span className="text-right font-semibold text-emphasis">{displayMinutes(item.prescribedWorkMs)} prescribed min</span>
              </li>)}
            </ul>
          </div>

          <div className={`mt-4 gap-1 rounded-2xl border border-line bg-surface p-5 ${desktopClass}`} style={{ gridTemplateColumns: `repeat(${trend.length}, minmax(0, 1fr))` }}>
            {trend.map((item) => <div key={item.date} className="flex min-w-0 flex-col items-center gap-2">
              <span className="text-xs">{displayMinutes(item.prescribedWorkMs)}</span>
              <div className="flex h-28 w-full items-end rounded bg-subtle p-1">
                <div className="w-full rounded bg-action" style={{ height: `${Math.max(item.prescribedWorkMs ? 8 : 0, item.prescribedWorkMs / max * 100)}%` }} />
              </div>
              <time dateTime={item.date} className="text-xs text-muted">{item.date.slice(5)}</time>
            </div>)}
          </div>
        </>
      )}
    </section>
  );
}

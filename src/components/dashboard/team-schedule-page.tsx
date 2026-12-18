import ScheduleCalendar from "@/components/dashboard/schedule-calendar";
import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { loadTeamAttendance } from "@/lib/team-attendance-server";
import {
  attendanceStatus,
  completedLate,
  formatScheduledDate,
  localDate,
  type AttendanceSession,
  type AttendanceStatus,
} from "@/lib/team-attendance";

export type TeamScheduleProps = {
  navigationPath?: string;
  selectedTeam?: string;
  params: Promise<{ teamId: string }>;
  searchParams: Promise<{
    view?: string;
    date?: string;
    athlete?: string;
    status?: string;
    from?: string;
    to?: string;
  }>;
};

const tones: Record<AttendanceStatus, string> = {
  completed: "bg-subtle text-emphasis",
  pending: "bg-warning-surface text-warning",
  upcoming: "bg-subtle text-secondary",
  missed: "bg-danger-surface text-danger",
  cancelled: "bg-raised text-secondary",
};

function Row({
  session,
  today,
  teamId,
}: {
  session: AttendanceSession;
  today: string;
  teamId: string;
}) {
  const status = attendanceStatus(session, today);
  const completedDate = session.completedAt
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Chicago",
        month: "short",
        day: "numeric",
      }).format(new Date(session.completedAt))
    : null;

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Link
            className="font-semibold text-emphasis hover:text-emphasis"
            href={`/teams/${teamId}/athletes/${session.athleteId}`}
          >
            {session.athleteName}
          </Link>
          <h3 className="mt-1 text-lg font-semibold">{session.workoutName}</h3>
          <p className="mt-1 text-sm text-muted">
            {formatScheduledDate(session.scheduledDate)}
            {completedDate ? ` · Completed ${completedDate}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${tones[status]}`}
          >
            {status}
          </span>
          {completedLate(session) && (
            <span className="text-xs text-warning">Completed late</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function TeamSchedulePage({ params, searchParams, navigationPath, selectedTeam }: TeamScheduleProps) {
  const { teamId } = await params;
  const query = await searchParams;
  const { team, sessions, athletes } = await loadTeamAttendance(teamId);
  const today = localDate(new Date());
  const shown = sessions.filter(
    (session) =>
      (!query.athlete || session.athleteId === query.athlete) &&
      (!query.status || attendanceStatus(session, today) === query.status) &&
      (!query.from || session.scheduledDate >= query.from) &&
      (!query.to || session.scheduledDate <= query.to)
  );
  const sections = [
    { title: "Today", rows: shown.filter((session) => session.scheduledDate === today) },
    { title: "Upcoming", rows: shown.filter((session) => session.scheduledDate > today) },
    {
      title: "Recent / Past",
      rows: shown
        .filter((session) => session.scheduledDate < today)
        .sort((first, second) => second.scheduledDate.localeCompare(first.scheduledDate)),
    },
  ];

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl"><BrandMasthead />
        <Link href={`/teams/${teamId}`} className="text-sm text-emphasis">
          ← Back to {team.name}
        </Link>
        <header className="my-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
            Coach Schedule
          </p>
          <h1 className="mt-2 text-4xl font-bold">{team.name} training</h1>
          <p className="mt-3 text-muted">
            Scheduled-session attendance in America/Chicago.
          </p>
        </header>

        <div className="mb-5"><Link className="inline-flex min-h-11 items-center rounded-xl bg-action px-5 py-3 font-semibold text-on-action" href={`/teams/${teamId}/assign`}>Assign a plan</Link></div>

        <form method="get" aria-label="Schedule filters" className="mb-8 grid gap-3 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-5">
          <button type="submit" className="rounded-lg bg-action p-3 font-semibold text-on-action">
            Apply Filter
          </button>
          {selectedTeam && <input type="hidden" name="team" value={selectedTeam} />}
          <input type="hidden" name="view" value={query.view === "week" ? "week" : "month"} /><input type="hidden" name="date" value={query.date ?? today} />
          <select aria-label="Athlete" name="athlete" defaultValue={query.athlete ?? ""} className="rounded-lg bg-background p-3">
            <option value="">All athletes</option>
            {athletes.map((athlete) => (
              <option key={athlete.id} value={athlete.id}>
                {athlete.name}
              </option>
            ))}
          </select>
          <select aria-label="Assignment status" name="status" defaultValue={query.status ?? ""} className="rounded-lg bg-background p-3">
            <option value="">All statuses</option>
            {Object.keys(tones).map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          <input aria-label="From date" name="from" type="date" defaultValue={query.from} className="rounded-lg bg-background p-3" />
          <input aria-label="To date" name="to" type="date" defaultValue={query.to} className="rounded-lg bg-background p-3" />

        </form>
        <ScheduleCalendar path={navigationPath} contextTeam={selectedTeam} teamId={teamId} today={today} date={query.date} view={query.view === "week" ? "week" : "month"} sessions={shown} filters={{ athlete: query.athlete, status: query.status, from: query.from, to: query.to }} />

        {sections.map((section) => (
          <section key={section.title} className="mb-9">
            <h2 className="mb-4 text-2xl font-semibold">
              {section.title} <span className="text-base text-muted">({section.rows.length})</span>
            </h2>
            <div className="space-y-3">
              {section.rows.length ? (
                section.rows.map((session) => (
                  <Row key={session.id} session={session} today={today} teamId={teamId} />
                ))
              ) : (
                <p className="rounded-2xl border border-line bg-surface p-5 text-muted">
                  No matching sessions.
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

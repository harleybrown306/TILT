import type { DurableAthlete } from "./team-roster-server";
export type RosterGroup = { id: string; name: string; athleteIds: string[] };
export type RosterViewAthlete = DurableAthlete & { number: number | null };
export function rosterView(athletes: RosterViewAthlete[], groups: RosterGroup[], filters: { name: string; number: string; group: string; sort: string }) {
  const group = groups.find(row => row.id === filters.group);
  return athletes.filter(row => (!filters.group || Boolean(group?.athleteIds.includes(row.athleteId)))
    && (!filters.name || (row.lastName ?? "").toLocaleLowerCase().includes(filters.name.trim().toLocaleLowerCase()))
    && (!filters.number || (filters.number === "unassigned" ? row.number === null : row.number !== null && String(row.number) === filters.number)))
    .sort((a,b) => (filters.sort === "number" ? (a.number ?? Infinity) - (b.number ?? Infinity) : 0)
      || (a.lastName ?? "\uffff").localeCompare(b.lastName ?? "\uffff") || (a.firstName ?? a.displayName).localeCompare(b.firstName ?? b.displayName) || a.athleteId.localeCompare(b.athleteId));
}

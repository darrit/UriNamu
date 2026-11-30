import { displayName, isDeceased, type Family } from "./domain";
import { validDate } from "./dates";

/** One birth or wedding. `date` is YYYY-MM-DD, YYYY, or empty when unknown. */
export interface FamilyDate {
  kind: "birth" | "wedding";
  /** Person id for a birth, union id for a wedding. */
  id: string;
  names: string[];
  date: string;
  /** Which of the names belong to someone who has died. */
  gone: boolean[];
  /** The person, or at least one partner, has died. */
  deceased: boolean;
  /** Death date of a deceased person. Only set for births. */
  died: string;
  divorced: boolean;
}

export interface DateFilter {
  births: boolean;
  weddings: boolean;
  deceased: boolean;
  divorced: boolean;
}

export const allDates: DateFilter = {
  births: true,
  weddings: true,
  deceased: true,
  divorced: true,
};

export function familyDates(family: Family): FamilyDate[] {
  const members = new Map(family.members.map((p) => [p.id, p]));
  const births: FamilyDate[] = family.members.map((p) => ({
    kind: "birth",
    id: p.id,
    names: [displayName(p)],
    date: p.born,
    gone: [isDeceased(p)],
    deceased: isDeceased(p),
    died: p.died,
    divorced: false,
  }));
  const weddings: FamilyDate[] = family.unions
    .filter((u) => u.marriage === "married" || u.marriage === "divorced")
    .map((u) => {
      const partners = [members.get(u.a)!, members.get(u.b)!];
      return {
        kind: "wedding",
        id: u.id,
        names: partners.map(displayName),
        date: u.marriedOn ?? "",
        gone: partners.map(isDeceased),
        deceased: partners.some(isDeceased),
        died: "",
        divorced: u.marriage === "divorced",
      };
    });
  return [...births, ...weddings];
}

/** Names as shown in lists and calendar entries, each deceased person marked with †. */
export const dateTitle = (item: FamilyDate) =>
  item.names.map((name, i) => (item.gone[i] ? `${name} †` : name)).join(" & ");

export function filterDates(items: FamilyDate[], filter: DateFilter, query = "") {
  const q = query.trim().toLocaleLowerCase();
  return items.filter(
    (item) =>
      (item.kind === "birth" ? filter.births : filter.weddings) &&
      (filter.deceased || !item.deceased) &&
      (filter.divorced || !item.divorced) &&
      (!q || item.names.some((name) => name.toLocaleLowerCase().includes(q))),
  );
}

/** Only a complete date can be placed on a calendar day. */
export const hasDay = (item: FamilyDate) =>
  item.date.length === 10 && validDate(item.date);

export const isLeapYear = (year: number) =>
  year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

export const isoDay = (year: number, month: number, day: number) =>
  `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

/** Month and day on which a date is celebrated in a year. 29 February falls back to the 28th. */
export function anniversary(date: string, year: number) {
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  return {
    month,
    day: month === 2 && day === 29 && !isLeapYear(year) ? 28 : day,
  };
}

export interface Occurrence {
  item: FamilyDate;
  day: number;
  /** Years since the original date. Zero is the day itself. */
  years: number;
}

/** Births and anniversaries in one month (1–12), never before the original year. */
export function monthOccurrences(
  items: FamilyDate[],
  year: number,
  month: number,
): Occurrence[] {
  return items
    .filter(hasDay)
    .flatMap((item) => {
      const since = year - Number(item.date.slice(0, 4));
      const on = anniversary(item.date, year);
      return since >= 0 && on.month === month
        ? [{ item, day: on.day, years: since }]
        : [];
    })
    .sort(
      (a, b) =>
        a.day - b.day || a.item.names[0].localeCompare(b.item.names[0]),
    );
}

/** Day numbers laid out in weeks. `weekStart` is 0 for Sunday, 1 for Monday. */
export function monthCells(
  year: number,
  month: number,
  weekStart: 0 | 1,
): (number | null)[] {
  const first = new Date(Date.UTC(2000, 0, 1));
  first.setUTCFullYear(year, month - 1, 1);
  const last = new Date(first);
  last.setUTCMonth(month, 0);
  const lead = (first.getUTCDay() - weekStart + 7) % 7;
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: last.getUTCDate() }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Whole years from one full date to another. */
export function yearsBetween(from: string, to: string) {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4));
  return to.slice(5) < from.slice(5) ? years - 1 : years;
}

export type DateSort = "calendar" | "date" | "name";

/** Unknown dates always come last. In calendar order, year-only entries follow full dates. */
export function sortDates(items: FamilyDate[], sort: DateSort) {
  const key = (item: FamilyDate) => {
    if (sort === "name") return "";
    if (!item.date) return "~~";
    if (sort === "date") return item.date;
    return hasDay(item) ? item.date.slice(5) : `~${item.date}`;
  };
  return [...items].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    if (x !== y) return x < y ? -1 : 1;
    return a.names.join(" ").localeCompare(b.names.join(" "));
  });
}

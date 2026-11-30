import { displayName, isDeceased, type Family } from "./domain";
import { definitelyBefore, validDate } from "./dates";

/** One birth, wedding or death. `date` is YYYY-MM-DD, YYYY, or empty when unknown. */
export interface FamilyDate {
  kind: "birth" | "wedding" | "death";
  /** Union id for a wedding, otherwise person id. */
  id: string;
  names: string[];
  /** Person ids in the order of the names. */
  people: string[];
  date: string;
  /** Which of the names belong to someone who has died. */
  gone: boolean[];
  /** The person, or at least one partner, has died. */
  deceased: boolean;
  /** Birth and death date of the person. Empty for weddings. */
  born: string;
  died: string;
  divorced: boolean;
}

export interface DateFilter {
  births: boolean;
  weddings: boolean;
  deaths: boolean;
  deceased: boolean;
  divorced: boolean;
}

export const allDates: DateFilter = {
  births: true,
  weddings: true,
  deaths: true,
  deceased: true,
  divorced: true,
};

export function familyDates(family: Family): FamilyDate[] {
  const members = new Map(family.members.map((p) => [p.id, p]));
  const births: FamilyDate[] = family.members.map((p) => ({
    kind: "birth",
    id: p.id,
    names: [displayName(p)],
    people: [p.id],
    date: p.born,
    gone: [isDeceased(p)],
    deceased: isDeceased(p),
    born: p.born,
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
        people: partners.map((p) => p.id),
        date: u.marriedOn ?? "",
        gone: partners.map(isDeceased),
        deceased: partners.some(isDeceased),
        born: "",
        died: "",
        divorced: u.marriage === "divorced",
      };
    });
  // Also covers people marked as deceased whose death date is unknown.
  const deaths: FamilyDate[] = births
    .filter((item) => item.deceased)
    .map((item) => ({ ...item, kind: "death", date: item.died }));
  return [...births, ...weddings, ...deaths];
}

/** Names as shown in lists and calendar entries, each deceased person marked with †. */
export const dateTitle = (item: FamilyDate) =>
  item.names.map((name, i) => (item.gone[i] ? `${name} †` : name)).join(" & ");

const filterKey = {
  birth: "births",
  wedding: "weddings",
  death: "deaths",
} as const;

export function filterDates(items: FamilyDate[], filter: DateFilter, query = "") {
  const q = query.trim().toLocaleLowerCase();
  return items.filter(
    (item) =>
      filter[filterKey[item.kind]] &&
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

/** Dates and their anniversaries in one month (1–12), never before the original year. */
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

export interface Marriage {
  wedding: FamilyDate;
  partner: string;
  partnerGone: boolean;
  partnerDied: string;
}

export interface PersonRow {
  /** The person's birth entry, which also carries the death date. */
  person: FamilyDate;
  /** Oldest first, undated last. */
  marriages: Marriage[];
  /** Marital status today, or at the time of death for a deceased person. */
  status: "married" | "widowed" | "divorced" | "";
}

/**
 * One row per person. Hiding deceased people keeps them as partners of the
 * living; hiding divorced couples keeps both people in the list.
 */
export function personRows(
  items: FamilyDate[],
  filter: DateFilter,
  query = "",
  sort: DateSort = "calendar",
): PersonRow[] {
  const q = query.trim().toLocaleLowerCase();
  const weddings = sortDates(
    items.filter((item) => item.kind === "wedding"),
    "date",
  );
  const deathDates = new Map(
    items
      .filter((item) => item.kind === "birth")
      .map((item) => [item.id, item.died]),
  );
  const people = items.filter(
    (item) => item.kind === "birth" && (filter.deceased || !item.deceased),
  );
  return sortDates(people, sort).flatMap((person) => {
    const all: Marriage[] = weddings.flatMap((wedding) => {
      const own = wedding.people.indexOf(person.id);
      if (own < 0) return [];
      const other = 1 - own;
      return [
        {
          wedding,
          partner: wedding.names[other],
          partnerGone: wedding.gone[other],
          partnerDied: deathDates.get(wedding.people[other]) ?? "",
        },
      ];
    });
    const current = all.filter((m) => !m.wedding.divorced);
    // A deceased person was widowed only if the partner certainly died first.
    // Missing dates and the same day count as married.
    const outlived = (m: Marriage) =>
      m.partnerGone &&
      (!person.deceased || definitelyBefore(m.partnerDied, person.died));
    const status: PersonRow["status"] = current.some((m) => !outlived(m))
        ? "married"
        : current.length
          ? "widowed"
          : all.length
            ? "divorced"
            : "";
    const marriages = all.filter((m) => filter.divorced || !m.wedding.divorced);
    const matches =
      !q ||
      [person.names[0], ...marriages.map((m) => m.partner)].some((name) =>
        name.toLocaleLowerCase().includes(q),
      );
    return matches ? [{ person, marriages, status }] : [];
  });
}

/**
 * Whole years a marriage has lasted: until today, or until the first partner
 * died. Null when a date is incomplete, and for divorces, which have no date.
 */
export function marriageYears(
  { person }: PersonRow,
  { wedding, partnerGone, partnerDied }: Marriage,
  today: string,
): number | null {
  if (wedding.divorced || !hasDay(wedding)) return null;
  const deaths = [
    ...(person.deceased ? [person.died] : []),
    ...(partnerGone ? [partnerDied] : []),
  ];
  if (deaths.some((date) => date.length !== 10)) return null;
  const end = deaths.sort()[0] ?? today;
  return end < wedding.date ? null : yearsBetween(wedding.date, end);
}

/**
 * The first day after `after` with a birthday or anniversary, as YYYY-MM-DD.
 * A day of "00" includes the whole month. Null when nothing follows.
 */
export function nextEventDay(items: FamilyDate[], after: string): string | null {
  const dated = items.filter(hasDay);
  if (!dated.length) return null;
  let year = Number(after.slice(0, 4));
  let month = Number(after.slice(5, 7));
  // Every date recurs yearly, from its own year onwards.
  const last = Math.min(
    9999,
    Math.max(year, ...dated.map((item) => Number(item.date.slice(0, 4)))) + 1,
  );
  while (year <= last) {
    for (const { day } of monthOccurrences(dated, year, month)) {
      const iso = isoDay(year, month, day);
      if (iso > after) return iso;
    }
    if (month === 12) {
      month = 1;
      year++;
    } else month++;
  }
  return null;
}

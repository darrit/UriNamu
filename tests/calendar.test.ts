import { describe, expect, it } from "vitest";
import {
  allDates,
  dateTitle,
  familyDates,
  filterDates,
  marriageYears,
  monthCells,
  nextEventDay,
  monthOccurrences,
  personRows,
  sortDates,
  yearsBetween,
} from "../src/calendar";
import { buildIcs } from "../src/ics";
import { newPerson, unionKey, type Family, type Person } from "../src/domain";

const person = (id: string, name: string, extra: Partial<Person> = {}): Person => ({
  ...newPerson(),
  id,
  name,
  ...extra,
});

const family: Family = {
  version: 2,
  name: "Test",
  members: [
    person("a", "Anna", { born: "1960-03-14" }),
    person("b", "Ben", { born: "1958", died: "2020-01-02" }),
    person("c", "Cleo", { born: "1996-02-29" }),
    person("d", "Dana"),
  ],
  unions: [
    {
      id: unionKey("a", "b"),
      a: "a",
      b: "b",
      status: "active",
      ended: false,
      marriage: "married",
      marriedOn: "1984-03-14",
    },
    {
      id: unionKey("c", "d"),
      a: "c",
      b: "d",
      status: "active",
      ended: false,
      marriage: "unspecified",
    },
  ],
};
const items = familyDates(family);

describe("Familientermine", () => {
  it("sammelt jede Person und nur Ehen", () => {
    expect(items.filter((i) => i.kind === "birth")).toHaveLength(4);
    const weddings = items.filter((i) => i.kind === "wedding");
    expect(weddings).toHaveLength(1);
    expect(dateTitle(weddings[0])).toBe("Anna & Ben †");
  });

  it("führt Sterbedaten auch ohne bekannten Tag", () => {
    const deaths = familyDates({
      ...family,
      members: [
        ...family.members,
        person("e", "Emil", { born: "1930-05-01", died: "2001-03-02" }),
        person("f", "Frida", { deceased: true }),
      ],
    }).filter((i) => i.kind === "death");
    expect(deaths.map((i) => [i.id, i.date, i.born])).toEqual([
      ["b", "2020-01-02", "1958"],
      ["e", "2001-03-02", "1930-05-01"],
      ["f", "", ""],
    ]);
    expect(monthOccurrences(deaths, 2026, 3).map((o) => o.years)).toEqual([25]);
  });

  it("fasst jede Person mit Ehen und Status in einer Zeile zusammen", () => {
    const rows = personRows(items, allDates, "", "name");
    expect(
      rows.map((r) => [r.person.id, r.status, r.marriages.map((m) => m.partner)]),
    ).toEqual([
      ["a", "widowed", ["Ben"]],
      ["b", "married", ["Anna"]],
      ["c", "", []],
      ["d", "", []],
    ]);
    const living = personRows(items, { ...allDates, deceased: false }, "ben");
    expect(living.map((r) => r.person.id)).toEqual(["a"]);
    const divorced = familyDates({
      ...family,
      unions: [{ ...family.unions[0], status: "separated", marriage: "divorced" }],
    });
    const hidden = personRows(divorced, { ...allDates, divorced: false }, "", "name");
    expect([hidden[0].status, hidden[0].marriages]).toEqual(["divorced", []]);
  });

  it("unterscheidet beim Tod zwischen verheiratet und verwitwet", () => {
    const statusOfBen = (anna: Partial<Person>) =>
      personRows(
        familyDates({
          ...family,
          members: family.members.map((p) => (p.id === "a" ? { ...p, ...anna } : p)),
        }),
        allDates,
      ).find((r) => r.person.id === "b")!.status;
    // Ben died on 2020-01-02.
    expect(statusOfBen({ died: "2019-12-31" })).toBe("widowed");
    expect(statusOfBen({ died: "2019" })).toBe("widowed");
    expect(statusOfBen({ died: "2021-01-01" })).toBe("married");
    expect(statusOfBen({ died: "2020-01-02" })).toBe("married");
    expect(statusOfBen({ died: "2020" })).toBe("married");
    expect(statusOfBen({ deceased: true })).toBe("married");
  });

  it("zählt Ehejahre bis heute oder bis zum ersten Todesfall", () => {
    const years = (list: Family, id = "a") => {
      const row = personRows(familyDates(list), allDates).find((r) => r.person.id === id)!;
      return marriageYears(row, row.marriages[0], "2026-11-30");
    };
    // Ben died on 2020-01-02, before the 36th wedding anniversary.
    expect(years(family)).toBe(35);
    expect(years(family, "b")).toBe(35);
    const ben = (extra: Partial<Person>): Family => ({
      ...family,
      members: family.members.map((p) => (p.id === "b" ? { ...p, ...extra } : p)),
    });
    expect(years(ben({ died: "" }))).toBe(42);
    expect(years(ben({ died: "2020" }))).toBeNull();
    expect(
      years({
        ...family,
        unions: [{ ...family.unions[0], status: "separated", marriage: "divorced" }],
      }),
    ).toBeNull();
  });

  it("springt zum nächsten Termin, auch über den Jahreswechsel", () => {
    // Same day for a birthday and a wedding counts as one step.
    expect(nextEventDay(items, "2026-03-00")).toBe("2026-03-14");
    expect(nextEventDay(items, "2026-03-14")).toBe("2027-01-02");
    expect(nextEventDay(items, "2027-01-02")).toBe("2027-02-28");
    // Before the first date, the search runs on to its original year.
    expect(nextEventDay(items, "1900-01-00")).toBe("1960-03-14");
    expect(nextEventDay(filterDates(items, allDates, "dana"), "2026-01-00")).toBeNull();
  });

  it("filtert nach Art, Verstorbenen und Suche", () => {
    expect(filterDates(items, { ...allDates, deceased: false })).toHaveLength(3);
    expect(filterDates(items, { ...allDates, weddings: false })).toHaveLength(5);
    expect(filterDates(items, { ...allDates, deaths: false })).toHaveLength(5);
    expect(filterDates(items, allDates, "ben")).toHaveLength(3);
  });

  it("setzt nur vollständige Daten in den Monat, nie vor dem Ursprungsjahr", () => {
    expect(
      monthOccurrences(items, 2026, 3).map((o) => [o.item.kind, o.day, o.years]),
    ).toEqual([
      ["birth", 14, 66],
      ["wedding", 14, 42],
    ]);
    expect(monthOccurrences(items, 1970, 3)).toHaveLength(1);
    expect(monthOccurrences(items, 2026, 1).map((o) => o.item.kind)).toEqual(["death"]);
    expect(monthOccurrences(items, 2026, 4)).toHaveLength(0);
  });

  it("zeigt den 29. Februar in anderen Jahren am 28.", () => {
    expect(monthOccurrences(items, 2027, 2)[0].day).toBe(28);
    expect(monthOccurrences(items, 2028, 2)[0].day).toBe(29);
  });

  it("legt Wochen mit gewähltem Wochenbeginn an", () => {
    // 1 November 2026 is a Sunday.
    expect(monthCells(2026, 11, 0)[0]).toBe(1);
    expect(monthCells(2026, 11, 1).indexOf(1)).toBe(6);
    expect(monthCells(2026, 11, 1).length % 7).toBe(0);
    expect(monthCells(2028, 2, 1).filter(Boolean)).toHaveLength(29);
  });

  it("sortiert nach Jahreslauf mit unbekannten Daten am Ende", () => {
    const births = items.filter((i) => i.kind === "birth");
    expect(sortDates(births, "calendar").map((i) => i.id)).toEqual(["c", "a", "b", "d"]);
    expect(sortDates(births, "date").map((i) => i.id)).toEqual(["b", "a", "c", "d"]);
    expect(yearsBetween("1960-03-14", "2026-03-13")).toBe(65);
    expect(yearsBetween("1960-03-14", "2026-03-14")).toBe(66);
  });
});

describe("ICS-Export", () => {
  const build = (list = items, summary = "Termin") =>
    buildIcs(
      list,
      {
        calendarName: "Familie; Test, eins",
        summary: () => summary,
        description: () => "Zeile 1\nZeile 2",
      },
      new Date("2026-11-30T10:20:30.456Z"),
    );

  it("schreibt jährliche ganztägige Termine nur für vollständige Daten", () => {
    const ics = build();
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(ics).toContain("UID:death-b@urinamu\r\n");
    expect(ics).toContain("DTSTAMP:20261130T102030Z\r\n");
    expect(ics).toContain("DTSTART;VALUE=DATE:19600314\r\nDTEND;VALUE=DATE:19600315\r\nRRULE:FREQ=YEARLY\r\n");
    expect(ics).toContain("UID:birth-a@urinamu\r\n");
    expect(ics).toContain("UID:wedding-a%7Cb@urinamu\r\n");
    expect(ics).toContain("X-WR-CALNAME:Familie\\; Test\\, eins\r\n");
    expect(ics).toContain("DESCRIPTION:Zeile 1\\nZeile 2\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("wiederholt den 29. Februar jedes Jahr", () => {
    expect(build([items[2]])).toContain("RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1");
  });

  it("beginnt sehr alte Termine erst 1900", () => {
    const old = { ...items[0], date: "1750-12-31" };
    expect(build([old])).toContain("DTSTART;VALUE=DATE:19001231\r\nDTEND;VALUE=DATE:19010101");
  });

  it("bricht lange Zeilen bei 75 Byte um, ohne Zeichen zu teilen", () => {
    const summary = "가족 家族 ".repeat(20);
    const ics = build([items[0]], summary);
    for (const line of ics.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`SUMMARY:${summary}`);
  });
});
